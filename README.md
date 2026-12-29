# SAEngine Plumbing

An engineer enters the fixtures, risers, tanks and roof drains of a building and gets the water demand, storage, pipe and stack sizes, supply pressures and rainwater sizes, with the code clause beside the checks. The program also designs the reinforced-concrete water tanks and lists the sleeves the risers need through the slabs. Fuel gas and medical gas piping are sized here too.

> **Status: first export, 0.1.0.** This repository holds the code of SAEngine Plumbing: its Python modules, its screens, its tests and its program definition; the history of its files comes from [saengine](https://github.com/Prince-Khan-workspace/saengine), at commit `8061b5b099cd`. Exported files are edited there and arrive here with the next export; this repository's own files are described in [AGENTS.md](AGENTS.md).

## Tabs

| Tab | What is on it |
| --- | --- |
| **Supply** | Water source, mains head and pumping hours, fixtures and population by storey, hot water, gas, and the ribbon's supply, fixture and water-quality tools. |
| **Drainage** | Soil, waste and vent stacks, drain gradients, septic tank and soak well, roof drains, gutters, downpipes and rainwater harvesting tools. |
| **Risers** | The storey plan with risers, tanks and roof drains, the riser and stack table, the branch runs to wet rooms, and the command that adds sleeves for risers outside a shaft. |
| **Sizing** | The plumbing report: demand and storage, riser and leader sizes, residual head per floor, pump duty, tank sizes and the tank design checks. |

## What the code already does

These exist in the single app today and move here.

- Works out population, daily demand and fixture units per storey and the building's peak hourly demand from the code pack's tables. ([demand.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/demand.py))
- Sizes the supply risers and floor branches, solves the supply network with WNTR running EPANET 2.2, and reports the head at each floor, the pressure zones and the transfer pump duty. ([hydraulics.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/hydraulics.py))
- Sizes soil and waste stacks, branches, vent stacks and building drains from drainage fixture units. ([drainage.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/drainage.py))
- Finds the run from a riser or stack to each wet room and the beams it crosses; this is a layout for coordination, not a pipe design. ([branches.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/branches.py))
- Divides the roof between its drains and sizes rainwater leaders, gutters, the storm drain and harvesting storage. ([rainwater.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/rainwater.py))
- Sizes the reservoir, overhead tank, septic tank and soak well, and proposes slab sleeves for risers that are not in a shaft or opening. ([report.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/report.py))
- Designs rectangular reinforced-concrete tanks from a shell model run in OpenSees, including crack width, flotation and bearing checks; soak wells are designed as rings. ([tanks.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/tanks.py))
- Sizes hot-water heaters (storage and recovery) and the recirculation loop. ([hot_water.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/hot_water.py))
- Sizes fuel gas pipes from appliances and medical gas pipes from outlets, with diversity factors. ([gas.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/plumbing/gas.py))

## Project files

**Edits or publishes**

- The plumbing, gas and medicalGas sections of 07 MEP/mep.json, which is one file shared by all five MEP programs today
- 07 MEP/mep.results/tank-designs.json and the tank models in 07 MEP/mep.results/tanks
- Schedules and reports from some ribbon tools, written to 11 Exports on request
- To publish: demand, storage, pipe sizes, check results and quantities, now computed on request or kept only as a summary
- To publish: overhead tank weights for FEM, the water pump motor size for Electrical, and requested sleeves for Coordination

**Reads, never edits**

| What | From |
| --- | --- |
| Storeys, slabs and openings (06 BIM/bim.json) | [SAEngine 3D BIM](https://github.com/Prince-Khan-workspace/saengine-bim) |
| Rooms used for fixture counts and population (05 Floor Plan/architecture.json) | [SAEngine Floor Plan](https://github.com/Prince-Khan-workspace/saengine-floorplan) |
| Soil report for soak wells and buried tanks (01 Soil Report/soil-report.json) | [SAEngine Soil](https://github.com/Prince-Khan-workspace/saengine-soil) |
| Concrete and steel for the tank design (03 Materials/materials.json) and object sizes for the room outlines (04 Objects/objects.json) | [SAEngine Libraries](https://github.com/Prince-Khan-workspace/saengine-libraries) |
| Ground level and code pack choice (02 Project Settings/project-settings.json) | [SAEngine Codes](https://github.com/Prince-Khan-workspace/saengine-codes) |
| Storey uses, shafts and openings (sections of 07 MEP/mep.json) | [SAEngine Coordination](https://github.com/Prince-Khan-workspace/saengine-coordination) |
| The fire report's results, which the plumbing report gets today by calling the fire code | [SAEngine Fire](https://github.com/Prince-Khan-workspace/saengine-fire) |

## The work, in order

1. Move the shared MEP helpers (code pack access, rooms, routing, plan geometry), plumbing.building and plumbing.tables into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core); HVAC, Electrical, Fire and the shared data model in saengine.library import some of them.
2. Move the tank design (plumbing.tanks, tanks_model, storage, sleeves) and the pipe-network solver into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core): Fire uses all of them except tanks_model directly, and Substructure uses the crack-width and flexure functions.
3. Give the plumbing, gas and medicalGas sections a single owner in the project store, separate from the rest of 07 MEP/mep.json.
4. Define schemas for the published results and change Drawings, BOQ, Fire, Electrical, Coordination and the IFC export in saengine.library to read them instead of importing the plumbing code.
5. Break the loop with Fire: the plumbing report calls the fire report, and the fire design reads the plumbing tanks. Each should read the other's last published value.
6. Take the plumbing plan, data tables, results and calculation windows out of the shared MEP editor (mepEditor.ts, mepDataPanels.contribution.ts) into an editor with the four tabs.
7. Move the plumbing request handlers and ribbon tools here, with the plumbing tests, and build the installer from [SAEngine Shell](https://github.com/Prince-Khan-workspace/saengine-shell).

## Done when

- [ ] The program installs and opens a project on a machine with no other SAEngine program.
- [ ] The import check reports no import from plumbing code into another program.
- [ ] The sample project gives the same demand, pipe sizes, residual heads and tank designs as the single app.
- [ ] With HVAC or Electrical open on the same project, saving in one does not change the other's data.

## What has to be untangled first

25 imports in this program's code reach into another program today.

| With | Imports | Repair |
| --- | ---: | --- |
| [SAEngine Coordination](https://github.com/Prince-Khan-workspace/saengine-coordination) | 11 | Move mep.code_pack, mep.rooms, mep.routing and the footprint and slab-panel helpers of mep.loads into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core). |
| [SAEngine FEM](https://github.com/Prince-Khan-workspace/saengine-fem) | 5 | Move the concrete section, bar and slab rules used by the tank design (design.rc, design.bars, design.slab, design.rc_detailing) into the structural calculations in [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core). |
| [SAEngine Substructure](https://github.com/Prince-Khan-workspace/saengine-substructure) | 4 | Move the earth pressure, subgrade stiffness, soil profile and settlement-limit functions used by the tank design into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core). |
| [SAEngine Soil](https://github.com/Prince-Khan-workspace/saengine-soil) | 2 | Move the bearing and settlement functions into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core), or read the published allowable bearing pressure from Soil. |
| [SAEngine Fire](https://github.com/Prince-Khan-workspace/saengine-fire) | 2 | Move the fire hazard lookup into the code tables in [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core), and read the fire results from Fire's published file instead of calling fire.report. |
| [SAEngine Electrical](https://github.com/Prince-Khan-workspace/saengine-electrical) | 1 | Move Frame, the reader of beam depths and slab thicknesses in electrical.risers, into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core). |

<details>
<summary>Code that moves in</summary>

| Path in the single app | What |
| --- | --- |
| [`python/src/saengine/plumbing`](https://github.com/Prince-Khan-workspace/saengine/tree/beta/python/src/saengine/plumbing) | Demand, supply, drainage, rainwater, tanks, hydraulics, hot water and gas; the parts other programs share go to [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core) first |
| [`python/src/saengine/features/mep_plumbing.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_plumbing.py) | Ribbon tools for supply, drainage and fixtures |
| [`python/src/saengine/features/mep_plumbing_design.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_plumbing_design.py) | Ribbon tools for hot water return, gas, vents, pumps and tanks |
| [`python/src/saengine/features/mep_plumbing_heating.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_plumbing_heating.py) | Ribbon tools for hot-water systems |
| [`python/src/saengine/features/mep_plumbing_quality.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_plumbing_quality.py) | Ribbon tools for water quality |
| [`python/src/saengine/features/mep_plumbing_rainwater.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_plumbing_rainwater.py) | Ribbon tools for roof drainage and harvesting |
| [`python/src/saengine/features/mep_drainage_review.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_drainage_review.py) | Ribbon tools for treatment, drainage review and harvesting |
| [`python/src/saengine/features/mep_fixtures.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_fixtures.py) | Ribbon tools for fixture schedules, connections and accessibility |
| [`python/src/saengine/features/mep_remaining_a.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_remaining_a.py) | Ten drainage tools; the import check counts this file under Coordination today |
| [`python/src/saengine/features/mep_remaining_b.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_remaining_b.py) | Two fixture tools; the import check counts this file under Coordination today |
| [`workbench/src/vs/workbench/contrib/saengineMep/browser/plumbingDocument.ts`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/workbench/src/vs/workbench/contrib/saengineMep/browser/plumbingDocument.ts) | Reads and writes the plumbing section |
| [`workbench/src/vs/workbench/contrib/saengineMep/browser/plumbingPlan.ts`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/workbench/src/vs/workbench/contrib/saengineMep/browser/plumbingPlan.ts) | Plumbing drawn over the storey plan |
| [`workbench/src/vs/workbench/contrib/saengineMep/browser/plumbingResults.ts`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/workbench/src/vs/workbench/contrib/saengineMep/browser/plumbingResults.ts) | Plumbing results page |

</details>

## Not here

- Standpipes, sprinklers and fire pumps: in [SAEngine Fire](https://github.com/Prince-Khan-workspace/saengine-fire)
- Chilled-water and condenser pipes: in [SAEngine HVAC](https://github.com/Prince-Khan-workspace/saengine-hvac)
- Clash tests and acceptance of sleeves: in [SAEngine Coordination](https://github.com/Prince-Khan-workspace/saengine-coordination)
- Footings, mats and piles: in [SAEngine Substructure](https://github.com/Prince-Khan-workspace/saengine-substructure)
- Plumbing drawing sheets: in [SAEngine Drawings](https://github.com/Prince-Khan-workspace/saengine-drawings)

## The suite

| | |
| --- | --- |
| Shared | [Core](https://github.com/Prince-Khan-workspace/saengine-core) · [Shell](https://github.com/Prince-Khan-workspace/saengine-shell) |
| Hub | [Hub](https://github.com/Prince-Khan-workspace/saengine-hub) |
| Setup | [Soil](https://github.com/Prince-Khan-workspace/saengine-soil) · [Codes](https://github.com/Prince-Khan-workspace/saengine-codes) · [Libraries](https://github.com/Prince-Khan-workspace/saengine-libraries) |
| Modeling | [Floor Plan](https://github.com/Prince-Khan-workspace/saengine-floorplan) · [3D BIM](https://github.com/Prince-Khan-workspace/saengine-bim) |
| MEP | **Plumbing** · [HVAC](https://github.com/Prince-Khan-workspace/saengine-hvac) · [Electrical](https://github.com/Prince-Khan-workspace/saengine-electrical) · [Fire](https://github.com/Prince-Khan-workspace/saengine-fire) · [Coordination](https://github.com/Prince-Khan-workspace/saengine-coordination) |
| Analysis | [FEM](https://github.com/Prince-Khan-workspace/saengine-fem) · [Substructure](https://github.com/Prince-Khan-workspace/saengine-substructure) |
| Deliverables | [BOQ](https://github.com/Prince-Khan-workspace/saengine-boq) · [Drawings](https://github.com/Prince-Khan-workspace/saengine-drawings) |

The programs install and run separately. They work on the same project folder.

## Licence

AGPL-3.0. See [LICENSE](LICENSE).
