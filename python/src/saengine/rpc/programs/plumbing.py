# SAEngine: Structural Analysis Engine
# Copyright (C) 2026 SAEngine contributors
# SPDX-License-Identifier: AGPL-3.0-only
"""Plumbing's JSON-RPC methods (registered by :mod:`saengine.rpc.host`).

- ``mep/plumbingReport`` ``{projectRoot, mepText?}`` -> the plumbing report (the default pack's Part 8
  sizing, ``tankDesigns``, ``hydraulics``, missing sleeves), JSON-safe
- ``mep/plumbingSizeTanks`` ``{projectRoot, mepText?}`` -> ``{tanks, notes}`` proposed tanks
- ``mep/plumbingSleeves`` ``{projectRoot, mepText?}`` -> ``{openings, notes}`` missing sleeves
- ``mep/plumbingOccupancies`` ``{}`` -> ``{occupancies}`` the default pack's Table 8.5.1's rows
"""

from __future__ import annotations

import threading
from pathlib import Path
from typing import Any

from saengine.jsonable import finite
from saengine.rpc.common import _load_mep_and_context, register_mep_systems
from saengine.rpc.shared import _first_line, _read_text

#: One plumbing report at a time: the server runs them in worker threads (a project's first tank
#: designs take half a minute), and they share the tank designs' cache file.
_PLUMBING_LOCK = threading.Lock()


def plumbing_report(
    project_root: str, mep_text: str | None = None, designs: bool | str = True
) -> dict[str, Any]:
    """The plumbing report (the default pack's Part 8 sizing, tank designs, hydraulics), JSON-safe
    (``saengine.plumbing.project.full_report``); never raises. ``designs="cached"``: the quick
    first pass, with the tank designs not yet cached listed as pending."""
    from saengine.plumbing.project import full_report

    try:
        if designs == "cached":
            return full_report(project_root, mep_text, designs="cached")
        with _PLUMBING_LOCK:
            return full_report(project_root, mep_text, designs=bool(designs))
    except Exception as error:  # noqa: BLE001 - a partly entered model must not fail the RPC
        return {"problems": [f"the plumbing report failed: {_first_line(error)}"]}


def plumbing_size_tanks(project_root: str, mep_text: str | None = None) -> dict[str, Any]:
    """The tanks SAEngine proposes, in 07 MEP's ``plumbing.tanks`` format: ``{tanks, notes}``
    or ``{problems}``."""
    from saengine.plumbing.report import plumbing_report as report

    result = report(project_root, mep_text)
    if "tanks" not in result:
        return {"problems": result.get("problems") or ["no plumbing report"]}
    return finite({"tanks": result["tanks"], "notes": result.get("notes", [])})


def plumbing_sleeves(project_root: str, mep_text: str | None = None) -> dict[str, Any]:
    """The sleeves the risers and stacks still need through the slabs (07 MEP openings, those
    no opening of 07 MEP already gives): ``{openings, notes}`` or ``{problems}``."""
    from saengine.library.mep import MEP_FILE, parse
    from saengine.plumbing.project import missing_sleeves
    from saengine.plumbing.report import plumbing_report as report

    result = report(project_root, mep_text)
    if "sleeves" not in result:
        return {"problems": result.get("problems") or ["no plumbing report"]}
    text = mep_text if mep_text is not None else _read_text(Path(project_root) / MEP_FILE)
    try:
        missing = missing_sleeves(parse(text), result["sleeves"])
    except ValueError as error:
        return {"problems": [f"{MEP_FILE} is not valid: {_first_line(error)}"]}
    return finite({"openings": missing, "notes": result.get("notes", [])})


def plumbing_occupancies() -> dict[str, Any]:
    """The default pack's Part 8 Table 8.5.1's occupancies: ``{occupancies: [{key, label, lpcd, ...}]}``."""
    from saengine.plumbing.project import occupancies

    return {"occupancies": occupancies()}


def plumbing_hot_water(
    project_root: str,
    *,
    supply_temp_c: float | None = None,
    cold_temp_c: float | None = None,
    loop_length_m: float | None = None,
    material: str | None = None,
) -> dict[str, Any]:
    """Domestic hot water heater sizing and recirculation loop hydraulics."""
    from saengine.codes.report_clauses import in_force
    from saengine.library.mep import HotWaterSystem, Plumbing
    from saengine.plumbing.hot_water import hot_water_results
    from saengine.services.rooms import with_rooms

    try:
        with in_force(project_root) as pack_problems:
            ctx = _load_mep_and_context(project_root)
            mep, _sources = with_rooms(ctx["mep"], ctx["rooms"])
            plumb = mep.plumbing or Plumbing()
            configured = plumb.hotWater is not None and bool(plumb.hotWater.enabled)
            hw_cfg = (plumb.hotWater or HotWaterSystem(enabled=True)).model_copy(
                update={
                    "enabled": True,
                    **({"storageTempC": float(supply_temp_c)} if supply_temp_c is not None else {}),
                    **({"coldTempC": float(cold_temp_c)} if cold_temp_c is not None else {}),
                    **({"loopLengthM": float(loop_length_m)} if loop_length_m is not None else {}),
                    **({"material": material} if material else {}),
                }
            )
            mep_mod = mep.model_copy(
                update={"plumbing": plumb.model_copy(update={"hotWater": hw_cfg})}
            )
            hw = hot_water_results(mep_mod, ctx["building"])
            notes: list[str] = []
            if not configured:
                notes.append(
                    "Computed using Hot Water defaults (07 MEP plumbing.hotWater is not yet configured)."
                )
            if not plumb.stories:
                notes.append(
                    "No plumbing storeys or wet rooms found; fixture hot-water demand is 0 L/h."
                )
            return finite(
                {
                    "configured": configured,
                    "hotWater": hw,
                    "notes": notes,
                    "problems": [*pack_problems, *ctx["problems"]],
                }
            )
    except Exception as error:  # noqa: BLE001
        return {
            "configured": False,
            "hotWater": None,
            "notes": [],
            "problems": [_first_line(error)],
        }


def plumbing_gas(
    project_root: str,
    *,
    fuel: str | None = None,
    supply_pressure_kpa: float | None = None,
    max_drop_kpa: float | None = None,
) -> dict[str, Any]:
    """Fuel gas (Pole's formula) and medical gas piping sizing."""
    from saengine.codes.report_clauses import in_force
    from saengine.library.mep import GasSystem
    from saengine.plumbing.gas import gas_results, medical_gas_results
    from saengine.services.rooms import with_rooms

    try:
        with in_force(project_root) as pack_problems:
            ctx = _load_mep_and_context(project_root)
            mep, _ = with_rooms(ctx["mep"], ctx["rooms"])
            gas_configured = getattr(mep, "gas", None) is not None
            medgas_configured = getattr(mep, "medicalGas", None) is not None
            notes: list[str] = []

            mep_mod = mep
            if gas_configured:
                gas_upd = mep.gas.model_copy(
                    update={
                        **({"fuel": fuel} if fuel in ("naturalGas", "lpg") else {}),
                        **(
                            {"supplyPressureKpa": float(supply_pressure_kpa)}
                            if supply_pressure_kpa is not None
                            else {}
                        ),
                        **({"maxDropKpa": float(max_drop_kpa)} if max_drop_kpa is not None else {}),
                    }
                )
                mep_mod = mep.model_copy(update={"gas": gas_upd})
            elif fuel or supply_pressure_kpa or max_drop_kpa:
                gas_tmp = GasSystem(
                    fuel=fuel if fuel in ("naturalGas", "lpg") else "naturalGas",
                    supplyPressureKpa=float(supply_pressure_kpa) if supply_pressure_kpa else None,
                    maxDropKpa=float(max_drop_kpa) if max_drop_kpa else None,
                )
                mep_mod = mep.model_copy(update={"gas": gas_tmp})
                notes.append("No fuel gas appliances or pipes defined yet in 07 MEP (gas).")

            gas = gas_results(mep_mod, ctx["building"])
            medgas = medical_gas_results(mep_mod, ctx["rooms"])
            if not gas_configured and not medgas_configured and not notes:
                notes.append(
                    "Neither fuel gas nor medical gas systems are configured in 07 MEP yet."
                )
            return finite(
                {
                    "gasConfigured": gas_configured,
                    "medicalGasConfigured": medgas_configured,
                    "gas": gas,
                    "medicalGas": medgas,
                    "notes": [
                        *notes,
                        *(gas.get("notes") or [] if gas else []),
                    ],
                    "problems": [
                        *pack_problems,
                        *ctx["problems"],
                    ],
                }
            )
    except Exception as error:  # noqa: BLE001
        return {"gas": None, "medicalGas": None, "notes": [], "problems": [_first_line(error)]}


def warm() -> None:
    """Imports ahead of the editor's first report: WNTR's takes a second or two, and the tank
    design's (the design package) many seconds cold."""
    import contextlib

    # Only a head start: when it fails, the report says what is missing.
    with contextlib.suppress(Exception):
        import saengine.plumbing.hydraulics
        import saengine.plumbing.project
        import saengine.plumbing.tanks  # noqa: F401


def register(server: Any) -> None:
    """Adds Plumbing's methods."""
    from saengine.rpc.host import _in_worker, _plain

    register_mep_systems(server)

    # A project's first tank designs take about half a minute (cached after): in a worker thread,
    # so the editor's other requests (the HVAC and electrical reports) are answered meanwhile.
    @server.feature("mep/plumbingReport")
    @_in_worker
    def _plumbing_report(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return plumbing_report(args["projectRoot"], args.get("mepText"), args.get("designs", True))

    @server.feature("mep/plumbingSizeTanks")
    def _plumbing_size_tanks(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return plumbing_size_tanks(args["projectRoot"], args.get("mepText"))

    @server.feature("mep/plumbingSleeves")
    def _plumbing_sleeves(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return plumbing_sleeves(args["projectRoot"], args.get("mepText"))

    @server.feature("mep/plumbingOccupancies")
    def _plumbing_occupancies(params: Any) -> dict[str, Any]:
        return plumbing_occupancies()

    @server.feature("mep/plumbingHotWater")
    @_in_worker
    def _mep_plumbing_hot_water(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return plumbing_hot_water(
            args["projectRoot"],
            supply_temp_c=args.get("supplyTempC"),
            cold_temp_c=args.get("coldTempC"),
            loop_length_m=args.get("loopLengthM"),
            material=args.get("material"),
        )

    @server.feature("mep/plumbingGas")
    @_in_worker
    def _mep_plumbing_gas(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return plumbing_gas(
            args["projectRoot"],
            fuel=args.get("fuel"),
            supply_pressure_kpa=args.get("supplyPressureKpa"),
            max_drop_kpa=args.get("maxDropKpa"),
        )
