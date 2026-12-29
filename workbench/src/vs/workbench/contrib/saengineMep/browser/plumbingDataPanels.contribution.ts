/*---------------------------------------------------------------------------------------------
 *  Copyright (c) SAEngine contributors. All rights reserved.
 *  Licensed under the AGPL-3.0-only license. See LICENSE in the repository root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Codicon } from '../../../../base/common/codicons.js';
import { localize } from '../../../../nls.js';
import { DataPanelRow } from '../../saengineProject/browser/engineDataPanelRegistry.js';
import { asArray, asBag, asStrings, formatScalar, num, openMepSectionAction, registerMepPanel, str } from './mepDataPanels.js';

registerMepPanel({
	id: 'saengine.mep.plumbing.hotWater',
	title: localize('u3.mep.hw.title', "Domestic Hot Water & Recirculation"),
	part: 'mep',
	icon: Codicon.beaker,
	help: localize('u3.mep.hw.help', "Sizes domestic hot water storage volume, recovery heater power [kW], supply header and recirculation loop piping."),
	fields: [
		{ key: 'supplyTempC', label: localize('u3.mep.hw.supTemp', "Storage Temp [°C]"), type: 'number', defaultValue: 60, min: 45, max: 80 },
		{ key: 'coldTempC', label: localize('u3.mep.hw.coldTemp', "Cold Water Temp [°C]"), type: 'number', defaultValue: 15, min: 5, max: 35 },
		{ key: 'loopLengthM', label: localize('u3.mep.hw.loopLen', "Loop Length [m] (0 = auto)"), type: 'number', defaultValue: 0, min: 0 },
		{
			key: 'material',
			label: localize('u3.mep.hw.mat', "Pipe Material"),
			type: 'select',
			defaultValue: 'PPR',
			options: [
				{ value: 'PPR', label: 'PPR' },
				{ value: 'CPVC', label: 'CPVC' },
				{ value: 'copper', label: localize('u3.mep.hw.matCopper', "Copper") },
				{ value: 'GI', label: 'GI' },
			],
		},
	],
	secondaryActions: openMepSectionAction('plumbing', localize('u3.mep.hw.openSec', "Open MEP Plumbing")),
	run: async (ctx, values) => {
		const loopVal = Number(values.loopLengthM);
		const raw = asBag(await ctx.engineRequest('mep/plumbingHotWater', {
			projectRoot: ctx.project!.root.fsPath,
			supplyTempC: Number(values.supplyTempC) || 60,
			coldTempC: Number(values.coldTempC) || 15,
			loopLengthM: Number.isFinite(loopVal) && loopVal > 0 ? loopVal : undefined,
			material: String(values.material || 'PPR'),
		}));
		const hw = asBag(raw.hotWater);
		const heater = asBag(hw.heater);
		const recirc = asBag(hw.recirculation);

		const heaterRows: DataPanelRow[] = [
			...(Object.keys(hw).length ? [
				{ parameter: localize('u3.mep.hw.hotUnits', "Hot Water Fixture Units"), value: num(hw.hotUnits) ?? 0, unit: 'FU' },
				{ parameter: localize('u3.mep.hw.supFlow', "Supply Header Flow"), value: num(hw.supplyFlowLpm) ?? 0, unit: 'L/min' },
				{ parameter: localize('u3.mep.hw.supPipe', "Supply Header Pipe"), value: num(hw.supplyPipeMm) ?? 0, unit: 'mm' },
			] : []),
			...Object.entries(heater).map(([k, v]) => ({ parameter: k, value: formatScalar(v), unit: '' })),
		];

		const recircRows: DataPanelRow[] = Object.entries(recirc).map(([k, v]) => ({
			parameter: k,
			value: formatScalar(v),
		}));

		return {
			metrics: [
				{ label: localize('u3.mep.hw.mPeak', "Peak Demand"), value: `${num(heater.peakDemandLph) ?? 0} L/h` },
				{ label: localize('u3.mep.hw.mStorage', "Storage Volume"), value: `${num(heater.storageVolumeL) ?? 0} L` },
				{ label: localize('u3.mep.hw.mPower', "Heater Power"), value: `${num(heater.powerKw) ?? 0} kW`, tone: num(heater.powerKw) ? 'ok' : 'neutral' },
				{ label: localize('u3.mep.hw.mHeader', "Supply Header"), value: hw.supplyPipeMm ? `DN${str(hw.supplyPipeMm)}` : '–' },
			],
			tables: [
				{
					id: 'heater',
					title: localize('u3.mep.hw.heaterTab', "Hot Water Heater & Supply"),
					columns: [
						{ key: 'parameter', title: localize('u3.mep.hw.colHParam', "Parameter") },
						{ key: 'value', title: localize('u3.mep.hw.colHVal', "Value") },
						{ key: 'unit', title: localize('u3.mep.hw.colHUnit', "Unit") },
					],
					rows: heaterRows,
				},
				{
					id: 'recirc',
					title: localize('u3.mep.hw.recircTab', "Recirculation Loop"),
					columns: [
						{ key: 'parameter', title: localize('u3.mep.hw.colRParam', "Parameter") },
						{ key: 'value', title: localize('u3.mep.hw.colRVal', "Value") },
					],
					rows: recircRows,
				},
			],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.plumbing.gas',
	title: localize('u3.mep.gas.title', "Fuel Gas & Medical Gas Piping"),
	part: 'mep',
	icon: Codicon.flame,
	help: localize('u3.mep.gas.help', "Sizes fuel gas (natural gas / LPG via Pole's formula) and medical gas (O2, N2O, vacuum, medical air, AGSS) piping systems."),
	fields: [
		{
			key: 'fuel',
			label: localize('u3.mep.gas.fuel', "Fuel Gas Type"),
			type: 'select',
			defaultValue: 'naturalGas',
			options: [
				{ value: 'naturalGas', label: localize('u3.mep.gas.natGas', "Natural Gas") },
				{ value: 'lpg', label: 'LPG' },
			],
		},
		{ key: 'supplyPressureKpa', label: localize('u3.mep.gas.supPress', "Supply Pressure [kPa] (0 = default)"), type: 'number', defaultValue: 0, min: 0, step: '0.5' },
		{ key: 'maxDropKpa', label: localize('u3.mep.gas.maxDrop', "Max Drop [kPa] (0 = default)"), type: 'number', defaultValue: 0, min: 0, step: '0.1' },
	],
	secondaryActions: openMepSectionAction('plumbing', localize('u3.mep.gas.openSec', "Open MEP Plumbing")),
	run: async (ctx, values) => {
		const supP = Number(values.supplyPressureKpa);
		const dropP = Number(values.maxDropKpa);
		const raw = asBag(await ctx.engineRequest('mep/plumbingGas', {
			projectRoot: ctx.project!.root.fsPath,
			fuel: String(values.fuel || 'naturalGas'),
			supplyPressureKpa: Number.isFinite(supP) && supP > 0 ? supP : undefined,
			maxDropKpa: Number.isFinite(dropP) && dropP > 0 ? dropP : undefined,
		}));
		const gas = asBag(raw.gas);
		const med = asBag(raw.medicalGas);
		const gasPipes = asArray(gas.pipes).map(asBag);
		const gasChecks = asArray(gas.checks).map(asBag);
		const medSystems = Object.values(asBag(med.systems)).map(asBag);

		const gasSummaryRows: DataPanelRow[] = [
			...(Object.keys(gas).length ? [
				{ item: localize('u3.mep.gas.sFuel', "Fuel"), value: str(gas.fuelLabel || gas.fuel), status: 'OK' },
				{ item: localize('u3.mep.gas.sApps', "Appliance Count"), value: str(gas.applianceCount, '0'), status: 'OK' },
				{ item: localize('u3.mep.gas.sConn', "Connected Load [kW]"), value: str(gas.connectedKw, '0'), status: 'OK' },
				{ item: localize('u3.mep.gas.sDiv', "Diversified Load [kW]"), value: `${str(gas.diversifiedKw, '0')} (DF ${str(gas.diversityFactor, '1')})`, status: 'OK' },
				{ item: localize('u3.mep.gas.sFlow', "Diversified Flow [m³/h]"), value: str(gas.flowM3h, '0'), status: 'OK' },
				{ item: localize('u3.mep.gas.sPress', "Supply / Max Drop [kPa]"), value: `${str(gas.supplyPressureKpa, '–')} / ${str(gas.maxDropKpa, '–')}`, status: 'OK' },
			] : []),
			...gasChecks.map(c => ({
				item: str(c.name),
				value: str(c.note, formatScalar(c.demand)),
				status: c.ok ? 'Pass' : 'Fail',
			})),
		];

		const gasPipeRows: DataPanelRow[] = gasPipes.map(p => ({
			id: str(p.id),
			story: str(p.story),
			lengthM: num(p.lengthM) ?? 0,
			flowM3h: num(p.flowM3h) ?? 0,
			diameter: num(p.diameter) ?? '–',
			required: num(p.required) ?? '–',
			dropKpa: num(p.dropKpa) ?? 0,
			velocityMs: num(p.velocityMs) ?? 0,
			status: p.ok ? 'Pass' : 'Fail',
		}));

		const medRows: DataPanelRow[] = medSystems.map(s => ({
			gas: str(s.gas),
			label: str(s.label),
			outlets: num(s.outlets) ?? 0,
			diversity: num(s.diversity) ?? 0,
			flowLpm: num(s.flowLpm) ?? 0,
			mainPipeMm: num(s.mainPipeMm) ?? '–',
			velocityMs: num(s.velocityMs) ?? 0,
		}));

		return {
			metrics: [
				{ label: localize('u3.mep.gas.mFuel', "Fuel"), value: str(gas.fuelLabel || gas.fuel, String(values.fuel)) },
				{ label: localize('u3.mep.gas.mFlow', "Gas Flow"), value: `${num(gas.flowM3h) ?? 0} m³/h` },
				{ label: localize('u3.mep.gas.mPipes', "Gas Pipes"), value: String(gasPipeRows.length) },
				{ label: localize('u3.mep.gas.mMed', "Medical Gas Systems"), value: String(medRows.length) },
			],
			tables: [
				{
					id: 'gasSummary',
					title: localize('u3.mep.gas.sumTab', "Fuel Gas Demand & Checks"),
					columns: [
						{ key: 'item', title: localize('u3.mep.gas.colItem', "Item / Check") },
						{ key: 'value', title: localize('u3.mep.gas.colVal', "Value / Note") },
						{ key: 'status', title: localize('u3.mep.gas.colStatus', "Status"), type: 'status' },
					],
					rows: gasSummaryRows,
					emptyMessage: localize('u3.mep.gas.noGas', "No fuel gas system configured in 07 MEP/mep.json yet."),
				},
				{
					id: 'gasPipes',
					title: localize('u3.mep.gas.pipesTab', "Fuel Gas Pipe Sizing"),
					columns: [
						{ key: 'id', title: localize('u3.mep.gas.colPId', "Pipe") },
						{ key: 'story', title: localize('u3.mep.gas.colPStory', "Story") },
						{ key: 'lengthM', title: localize('u3.mep.gas.colPLen', "Length [m]"), type: 'number', align: 'right' },
						{ key: 'flowM3h', title: localize('u3.mep.gas.colPFlow', "Flow [m³/h]"), type: 'number', align: 'right' },
						{ key: 'diameter', title: localize('u3.mep.gas.colPDia', "Provided [mm]"), type: 'number', align: 'right' },
						{ key: 'required', title: localize('u3.mep.gas.colPReq', "Required [mm]"), type: 'number', align: 'right' },
						{ key: 'dropKpa', title: localize('u3.mep.gas.colPDrop', "Drop [kPa]"), type: 'number', align: 'right' },
						{ key: 'velocityMs', title: localize('u3.mep.gas.colPVel', "Vel [m/s]"), type: 'number', align: 'right' },
						{ key: 'status', title: localize('u3.mep.gas.colPStatus', "Status"), type: 'status' },
					],
					rows: gasPipeRows,
					emptyMessage: localize('u3.mep.gas.noGasPipes', "No explicit fuel gas pipe runs defined in 07 MEP (see Notes for estimated header size)."),
				},
				{
					id: 'medGas',
					title: localize('u3.mep.gas.medTab', "Medical Gas Systems"),
					columns: [
						{ key: 'gas', title: localize('u3.mep.gas.colMGas', "Gas") },
						{ key: 'label', title: localize('u3.mep.gas.colMLabel', "Description") },
						{ key: 'outlets', title: localize('u3.mep.gas.colMOut', "Outlets"), type: 'number', align: 'right' },
						{ key: 'diversity', title: localize('u3.mep.gas.colMDiv', "Diversity"), type: 'number', align: 'right' },
						{ key: 'flowLpm', title: localize('u3.mep.gas.colMFlow', "Flow [L/min]"), type: 'number', align: 'right' },
						{ key: 'mainPipeMm', title: localize('u3.mep.gas.colMPipe', "Main [mm]"), type: 'number', align: 'right' },
						{ key: 'velocityMs', title: localize('u3.mep.gas.colMVel', "Vel [m/s]"), type: 'number', align: 'right' },
					],
					rows: medRows,
					emptyMessage: localize('u3.mep.gas.noMedGas', "No medical gas outlets or clinical rooms configured in 07 MEP."),
				},
			],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.plumbing.occupancies',
	title: localize('u3.mep.plbOcc.title', "Water Consumption Occupancies"),
	part: 'mep',
	requiresProject: false,
	icon: Codicon.book,
	help: localize('u3.mep.plbOcc.help', "Displays code-pack domestic water consumption rates (full facility and restricted lpcd) by building occupancy category."),
	secondaryActions: openMepSectionAction('plumbing', localize('u3.mep.plbOcc.openSec', "Open MEP Plumbing")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/plumbingOccupancies', {}));
		const rows: DataPanelRow[] = asArray(raw.occupancies).map(asBag).map(o => ({
			label: str(o.label),
			group: str(o.group, '–'),
			lpcd: num(o.lpcd) ?? '–',
			restricted: num(o.restricted) ?? '–',
			unit: str(o.unit, 'lpcd'),
			table: str(o.table, '–'),
			source: str(o.source, '–'),
		}));
		const tablesCount = new Set(rows.map(r => str(r.table)).filter(v => v && v !== '–')).size;
		return {
			metrics: [
				{ label: localize('u3.mep.plbOcc.mCount', "Occupancies"), value: String(rows.length) },
				{ label: localize('u3.mep.plbOcc.mTables', "Code Tables"), value: String(tablesCount) },
			],
			tables: [{
				id: 'occupancies',
				title: localize('u3.mep.plbOcc.tab', "Water Consumption Rates"),
				columns: [
					{ key: 'label', title: localize('u3.mep.plbOcc.colLabel', "Occupancy") },
					{ key: 'group', title: localize('u3.mep.plbOcc.colGroup', "Group") },
					{ key: 'lpcd', title: localize('u3.mep.plbOcc.colFull', "Full [L/day]"), type: 'number', align: 'right' },
					{ key: 'restricted', title: localize('u3.mep.plbOcc.colRest', "Restricted [L/day]"), type: 'number', align: 'right' },
					{ key: 'unit', title: localize('u3.mep.plbOcc.colUnit', "Basis") },
					{ key: 'table', title: localize('u3.mep.plbOcc.colTable', "Table") },
					{ key: 'source', title: localize('u3.mep.plbOcc.colSource', "Reference") },
				],
				rows,
			}],
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.plumbing.branches',
	title: localize('u3.mep.plbBr.title', "Wet-Room Supply & Drainage Branches"),
	part: 'mep',
	icon: Codicon.gitBranch,
	help: localize('u3.mep.plbBr.help', "Traces horizontal supply and drainage branch runs from risers/stacks to architectural wet rooms and flags structural beam crossings."),
	secondaryActions: openMepSectionAction('plumbing', localize('u3.mep.plbBr.openSec', "Open MEP Plumbing")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/plumbingReport', {
			projectRoot: ctx.project!.root.fsPath,
			designs: false,
		}));
		const rooms = asBag(raw.rooms);
		const branches = asArray(rooms.branches).map(asBag);
		const wetRooms = asArray(rooms.wetRooms).map(asBag);

		const branchRows: DataPanelRow[] = branches.map(b => {
			const beams = asStrings(b.beams);
			return {
				story: str(b.story),
				room: str(b.label || b.room),
				system: str(b.system),
				riser: str(b.riser, '–'),
				length: num(b.length) ?? 0,
				beamCount: beams.length,
				beams: beams.join(', ') || '–',
			};
		});

		const wetRoomRows: DataPanelRow[] = wetRooms.map(w => ({
			id: str(w.id),
			story: str(w.story),
			name: str(w.name),
			kind: str(w.kind, '–'),
			area: num(w.area) ?? 0,
		}));

		const totalCrossings = branchRows.reduce((acc, r) => acc + (num(r.beamCount) ?? 0), 0);
		return {
			metrics: [
				{ label: localize('u3.mep.plbBr.mBranches', "Branch Runs"), value: String(branchRows.length) },
				{ label: localize('u3.mep.plbBr.mRooms', "Wet Rooms"), value: String(wetRoomRows.length) },
				{ label: localize('u3.mep.plbBr.mBeams', "Beam Crossings"), value: String(totalCrossings), tone: totalCrossings ? 'warn' : 'ok' },
			],
			tables: [
				{
					id: 'branches',
					title: localize('u3.mep.plbBr.branchesTab', "Riser-to-Room Branches"),
					columns: [
						{ key: 'story', title: localize('u3.mep.plbBr.colStory', "Story") },
						{ key: 'room', title: localize('u3.mep.plbBr.colRoom', "Wet Room") },
						{ key: 'system', title: localize('u3.mep.plbBr.colSys', "System") },
						{ key: 'riser', title: localize('u3.mep.plbBr.colRiser', "Riser / Stack") },
						{ key: 'length', title: localize('u3.mep.plbBr.colLen', "Length [m]"), type: 'number', align: 'right' },
						{ key: 'beamCount', title: localize('u3.mep.plbBr.colCross', "Crossings"), type: 'number', align: 'right' },
						{ key: 'beams', title: localize('u3.mep.plbBr.colBeams', "Beams Crossed") },
					],
					rows: branchRows,
					emptyMessage: localize('u3.mep.plbBr.empty', "No wet-room branches computed yet (add architectural wet rooms and plumbing risers)."),
				},
				{
					id: 'wetRooms',
					title: localize('u3.mep.plbBr.roomsTab', "Wet Rooms"),
					columns: [
						{ key: 'id', title: localize('u3.mep.plbBr.colWId', "Room") },
						{ key: 'story', title: localize('u3.mep.plbBr.colWStory', "Story") },
						{ key: 'name', title: localize('u3.mep.plbBr.colWName', "Name") },
						{ key: 'kind', title: localize('u3.mep.plbBr.colWKind', "Kind") },
						{ key: 'area', title: localize('u3.mep.plbBr.colWArea', "Area [m²]"), type: 'number', align: 'right' },
					],
					rows: wetRoomRows,
				},
			],
			notes: [...asStrings(rooms.notes), ...asStrings(raw.notes)],
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.plumbing.drainage',
	title: localize('u3.mep.plbDrn.title', "Sanitary Drainage Stacks & Building Drains"),
	part: 'mep',
	icon: Codicon.arrowDown,
	help: localize('u3.mep.plbDrn.help', "Sizes soil, waste, combined and vent stacks plus horizontal building drains by drainage fixture units (DFU) and slope."),
	secondaryActions: openMepSectionAction('plumbing', localize('u3.mep.plbDrn.openSec', "Open MEP Plumbing")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/plumbingReport', {
			projectRoot: ctx.project!.root.fsPath,
			designs: false,
		}));
		const rawStacks = asArray(raw.stacks).map(asBag);
		const fallbackStacks = asArray(raw.risers).map(asBag).filter(r => ['soil', 'waste', 'soilWaste', 'vent'].includes(str(r.system)));
		const stacks = rawStacks.length ? rawStacks : fallbackStacks;
		const drains = asArray(raw.drains).map(asBag);

		const stackRows: DataPanelRow[] = stacks.map(s => ({
			id: str(s.id),
			system: str(s.system),
			units: num(s.units) ?? 0,
			required: num(s.required) ?? '–',
			diameter: num(s.diameter) ?? '–',
			status: s.ok === false ? 'Fail' : 'Pass',
			note: asStrings(s.notes).join('; ') || str(s.note, '–'),
		}));

		const drainRows: DataPanelRow[] = drains.map(d => {
			const slope = num(d.slope);
			const slopeLabel = slope && slope > 0 ? `1/${Math.round(1 / slope)}` : '–';
			return {
				name: str(d.name),
				units: num(d.units) ?? 0,
				slope: slopeLabel,
				diameter: num(d.diameter) ?? '–',
				status: d.ok === false ? 'Fail' : 'Pass',
				note: str(d.note, '–'),
			};
		});

		const totalDfu = drainRows.reduce((sum, r) => sum + (num(r.units) ?? 0), 0);
		const failing = [...stackRows, ...drainRows].filter(r => r.status === 'Fail').length;
		return {
			metrics: [
				{ label: localize('u3.mep.plbDrn.mStacks', "Stacks & Vents"), value: String(stackRows.length) },
				{ label: localize('u3.mep.plbDrn.mDrains', "Building Drains"), value: String(drainRows.length) },
				{ label: localize('u3.mep.plbDrn.mDfu', "Total DFU"), value: String(totalDfu) },
				{ label: localize('u3.mep.plbDrn.mFail', "Failing Checks"), value: String(failing), tone: failing ? 'fail' : 'ok' },
			],
			tables: [
				{
					id: 'stacks',
					title: localize('u3.mep.plbDrn.stacksTab', "Soil, Waste & Vent Stacks"),
					columns: [
						{ key: 'id', title: localize('u3.mep.plbDrn.colSId', "Stack") },
						{ key: 'system', title: localize('u3.mep.plbDrn.colSSys', "System") },
						{ key: 'units', title: localize('u3.mep.plbDrn.colSDfu', "Load [DFU]"), type: 'number', align: 'right' },
						{ key: 'required', title: localize('u3.mep.plbDrn.colSReq', "Required [mm]"), type: 'number', align: 'right' },
						{ key: 'diameter', title: localize('u3.mep.plbDrn.colSDia', "Provided [mm]"), type: 'number', align: 'right' },
						{ key: 'status', title: localize('u3.mep.plbDrn.colSStatus', "Status"), type: 'status' },
						{ key: 'note', title: localize('u3.mep.plbDrn.colSNote', "Note") },
					],
					rows: stackRows,
					emptyMessage: localize('u3.mep.plbDrn.noStacks', "No soil, waste or vent stacks configured in 07 MEP yet."),
				},
				{
					id: 'drains',
					title: localize('u3.mep.plbDrn.drainsTab', "Building Drains"),
					columns: [
						{ key: 'name', title: localize('u3.mep.plbDrn.colDName', "Drain") },
						{ key: 'units', title: localize('u3.mep.plbDrn.colDDfu', "Load [DFU]"), type: 'number', align: 'right' },
						{ key: 'slope', title: localize('u3.mep.plbDrn.colDSlope', "Slope") },
						{ key: 'diameter', title: localize('u3.mep.plbDrn.colDDia', "Diameter [mm]"), type: 'number', align: 'right' },
						{ key: 'status', title: localize('u3.mep.plbDrn.colDStatus', "Status"), type: 'status' },
						{ key: 'note', title: localize('u3.mep.plbDrn.colDNote', "Note") },
					],
					rows: drainRows,
				},
			],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.plumbing.rainwater',
	title: localize('u3.mep.plbRain.title', "Rainwater Leaders, Storm Drain & Harvesting"),
	part: 'mep',
	icon: Codicon.cloudDownload,
	help: localize('u3.mep.plbRain.help', "Computes roof drain catchments, leader & gutter sizes, horizontal storm drain diameter, and rainwater harvesting storage."),
	secondaryActions: openMepSectionAction('plumbing', localize('u3.mep.plbRain.openSec', "Open MEP Plumbing")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/plumbingReport', {
			projectRoot: ctx.project!.root.fsPath,
			designs: false,
		}));
		const rw = asBag(raw.rainwater);
		const drains = asArray(rw.drains).map(asBag);
		const leaders = asArray(rw.leaders).map(asBag);
		const storm = asBag(rw.stormDrain);
		const harvest = asBag(rw.harvesting);

		const drainRows: DataPanelRow[] = drains.map(d => ({
			id: str(d.id || d.drain),
			story: str(d.story, '–'),
			area: num(d.area) ?? 0,
			flow: num(d.flow) ?? 0,
			leader: num(d.leader) ?? '–',
			gutter: num(d.gutter) ?? '–',
			status: d.ok === false ? 'Fail' : 'Pass',
			note: str(d.source || d.note, '–'),
		}));

		const leaderRows: DataPanelRow[] = leaders.map(l => ({
			id: str(l.id),
			area: num(l.area) ?? 0,
			required: num(l.required) ?? '–',
			diameter: num(l.diameter) ?? '–',
			status: l.ok === false ? 'Fail' : 'Pass',
			note: asStrings(l.notes).join('; ') || str(l.note, '–'),
		}));

		const stormRows: DataPanelRow[] = [
			...(Object.keys(storm).length ? [
				{ parameter: localize('u3.mep.plbRain.sArea', "Total Roof Catchment"), value: `${num(storm.area) ?? 0} m²` },
				{ parameter: localize('u3.mep.plbRain.sFlow', "Storm Flow"), value: `${num(storm.flow) ?? 0} L/s` },
				{ parameter: localize('u3.mep.plbRain.sDia', "Storm Drain Diameter"), value: storm.diameter ? `Ø${str(storm.diameter)} mm` : '–' },
				{ parameter: localize('u3.mep.plbRain.sNote', "Storm Drain Basis"), value: str(storm.note, '–') },
			] : []),
			...(Object.keys(harvest).length ? [
				{ parameter: localize('u3.mep.plbRain.hReq', "Harvesting Required"), value: formatScalar(harvest.required) },
				{ parameter: localize('u3.mep.plbRain.hVol', "Harvest Storage Volume"), value: num(harvest.volume) !== undefined ? `${num(harvest.volume)!.toFixed(2)} m³` : '–' },
				{ parameter: localize('u3.mep.plbRain.hDays', "Storage Days"), value: formatScalar(harvest.days) },
			] : []),
		];

		const intensity = num(rw.intensity) ?? 0;
		const harvestVol = num(harvest.volume);
		return {
			metrics: [
				{ label: localize('u3.mep.plbRain.mInt', "Rainfall Intensity"), value: `${intensity.toFixed(1)} mm/h` },
				{ label: localize('u3.mep.plbRain.mDrains', "Roof Drains"), value: String(drainRows.length) },
				{ label: localize('u3.mep.plbRain.mLeaders', "Leaders"), value: String(leaderRows.length) },
				{ label: localize('u3.mep.plbRain.mHarvest', "Harvest Storage"), value: harvestVol !== undefined ? `${harvestVol.toFixed(1)} m³` : '–' },
			],
			tables: [
				{
					id: 'drains',
					title: localize('u3.mep.plbRain.drainsTab', "Roof Drains & Catchments"),
					columns: [
						{ key: 'id', title: localize('u3.mep.plbRain.colDId', "Drain") },
						{ key: 'story', title: localize('u3.mep.plbRain.colDStory', "Story") },
						{ key: 'area', title: localize('u3.mep.plbRain.colDArea', "Area [m²]"), type: 'number', align: 'right' },
						{ key: 'flow', title: localize('u3.mep.plbRain.colDFlow', "Flow [L/s]"), type: 'number', align: 'right' },
						{ key: 'leader', title: localize('u3.mep.plbRain.colDLeader', "Leader [mm]"), type: 'number', align: 'right' },
						{ key: 'gutter', title: localize('u3.mep.plbRain.colDGutter', "Gutter [mm]"), type: 'number', align: 'right' },
						{ key: 'status', title: localize('u3.mep.plbRain.colDStatus', "Status"), type: 'status' },
						{ key: 'note', title: localize('u3.mep.plbRain.colDNote', "Source") },
					],
					rows: drainRows,
					emptyMessage: localize('u3.mep.plbRain.noDrains', "No roof drains defined in 07 MEP yet."),
				},
				{
					id: 'leaders',
					title: localize('u3.mep.plbRain.leadersTab', "Rainwater Leaders"),
					columns: [
						{ key: 'id', title: localize('u3.mep.plbRain.colLId', "Leader") },
						{ key: 'area', title: localize('u3.mep.plbRain.colLArea', "Area [m²]"), type: 'number', align: 'right' },
						{ key: 'required', title: localize('u3.mep.plbRain.colLReq', "Required [mm]"), type: 'number', align: 'right' },
						{ key: 'diameter', title: localize('u3.mep.plbRain.colLDia', "Provided [mm]"), type: 'number', align: 'right' },
						{ key: 'status', title: localize('u3.mep.plbRain.colLStatus', "Status"), type: 'status' },
						{ key: 'note', title: localize('u3.mep.plbRain.colLNote', "Note") },
					],
					rows: leaderRows,
				},
				{
					id: 'storm',
					title: localize('u3.mep.plbRain.stormTab', "Storm Drain & Harvesting"),
					columns: [
						{ key: 'parameter', title: localize('u3.mep.plbRain.colSParam', "Parameter") },
						{ key: 'value', title: localize('u3.mep.plbRain.colSVal', "Value") },
					],
					rows: stormRows,
				},
			],
			notes: [...asStrings(rw.notes), ...asStrings(harvest.notes), ...asStrings(raw.notes)],
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.plumbing.septic',
	title: localize('u3.mep.plbSep.title', "Septic Tank, Soak Well & Separations"),
	part: 'mep',
	icon: Codicon.database,
	help: localize('u3.mep.plbSep.help', "Sizes septic tanks, soak wells (seepage pits) using soil percolation estimates, and checks code separation clearances."),
	secondaryActions: openMepSectionAction('plumbing', localize('u3.mep.plbSep.openSec', "Open MEP Plumbing")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/plumbingReport', {
			projectRoot: ctx.project!.root.fsPath,
			designs: false,
		}));
		const septic = asBag(raw.septic);
		const well = asBag(septic.soakWell);
		const seps = asArray(septic.separations).map(asBag);

		const sizingRows: DataPanelRow[] = [
			...(Object.keys(septic).length ? [
				{ item: localize('u3.mep.plbSep.tank', "Septic Tank"), parameter: localize('u3.mep.plbSep.users', "Equivalent Users"), value: formatScalar(septic.persons ?? septic.population), unit: 'persons' },
				{ item: localize('u3.mep.plbSep.tank', "Septic Tank"), parameter: localize('u3.mep.plbSep.reqVol', "Required Liquid Volume"), value: num(septic.volume) !== undefined ? (num(septic.volume)! / 1000).toFixed(2) : '–', unit: 'm³' },
				{ item: localize('u3.mep.plbSep.tank', "Septic Tank"), parameter: localize('u3.mep.plbSep.provVol', "Provided Liquid Volume"), value: num(septic.provided) !== undefined ? (num(septic.provided)! / 1000).toFixed(2) : '–', unit: 'm³' },
				{ item: localize('u3.mep.plbSep.tank', "Septic Tank"), parameter: localize('u3.mep.plbSep.dims', "Inside Length × Width × Depth"), value: `${str(septic.length, '–')} × ${str(septic.width, '–')} × ${str(septic.waterDepth, '–')}`, unit: 'mm' },
				{ item: localize('u3.mep.plbSep.tank', "Septic Tank"), parameter: localize('u3.mep.plbSep.count', "Tank Count"), value: formatScalar(septic.count), unit: 'nos' },
			] : []),
			...(Object.keys(well).length ? [
				{ item: localize('u3.mep.plbSep.well', "Soak Well"), parameter: localize('u3.mep.plbSep.wCount', "Well Count"), value: formatScalar(well.count), unit: 'nos' },
				{ item: localize('u3.mep.plbSep.well', "Soak Well"), parameter: localize('u3.mep.plbSep.wDia', "Diameter × Effective Depth"), value: `Ø${str(well.diameter, '–')} × ${str(well.waterDepth, '–')}`, unit: 'mm' },
				{ item: localize('u3.mep.plbSep.well', "Soak Well"), parameter: localize('u3.mep.plbSep.wPerc', "Soil Percolation Rate"), value: formatScalar(well.percolation), unit: 'min/25mm' },
				{ item: localize('u3.mep.plbSep.well', "Soak Well"), parameter: localize('u3.mep.plbSep.wAllow', "Effluent Allowance"), value: formatScalar(well.allowance), unit: 'L/m²/day' },
			] : []),
		];

		const sepRows: DataPanelRow[] = seps.map(c => ({
			name: str(c.name),
			demand: num(c.demand) ?? '–',
			capacity: num(c.capacity) ?? '–',
			unit: str(c.unit, 'm'),
			status: c.ok === false ? 'Fail' : 'Pass',
			note: str(c.note, '–'),
		}));

		const failing = sepRows.filter(r => r.status === 'Fail').length;
		const reqVolM3 = num(septic.volume) !== undefined ? (num(septic.volume)! / 1000).toFixed(2) : '–';
		return {
			metrics: [
				{ label: localize('u3.mep.plbSep.mUsers', "Users"), value: str(septic.persons ?? septic.population, '–') },
				{ label: localize('u3.mep.plbSep.mVol', "Required Volume"), value: reqVolM3 === '–' ? '–' : `${reqVolM3} m³` },
				{ label: localize('u3.mep.plbSep.mWells', "Soak Wells"), value: str(well.count, '0') },
				{ label: localize('u3.mep.plbSep.mFail', "Separation Fails"), value: String(failing), tone: failing ? 'fail' : 'ok' },
			],
			tables: [
				{
					id: 'sizing',
					title: localize('u3.mep.plbSep.sizingTab', "Septic Tank & Soak Well Sizing"),
					columns: [
						{ key: 'item', title: localize('u3.mep.plbSep.colItem', "Component") },
						{ key: 'parameter', title: localize('u3.mep.plbSep.colParam', "Parameter") },
						{ key: 'value', title: localize('u3.mep.plbSep.colVal', "Value") },
						{ key: 'unit', title: localize('u3.mep.plbSep.colUnit', "Unit") },
					],
					rows: sizingRows,
					emptyMessage: localize('u3.mep.plbSep.noSeptic', "Disposal is not set to septic or building population is 0."),
				},
				{
					id: 'separations',
					title: localize('u3.mep.plbSep.sepTab', "Separation Checks"),
					columns: [
						{ key: 'name', title: localize('u3.mep.plbSep.colSName', "Check") },
						{ key: 'demand', title: localize('u3.mep.plbSep.colSDem', "Required"), type: 'number', align: 'right' },
						{ key: 'capacity', title: localize('u3.mep.plbSep.colSCap', "Provided"), type: 'number', align: 'right' },
						{ key: 'unit', title: localize('u3.mep.plbSep.colSUnit', "Unit") },
						{ key: 'status', title: localize('u3.mep.plbSep.colSStatus', "Status"), type: 'status' },
						{ key: 'note', title: localize('u3.mep.plbSep.colSNote', "Note") },
					],
					rows: sepRows,
				},
			],
			notes: [...asStrings(septic.notes), ...asStrings(well.notes), ...asStrings(raw.notes)],
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.plumbing.hydraulics',
	title: localize('u3.mep.plbHyd.title', "Water Supply Hydraulics & Transfer Pump"),
	part: 'mep',
	icon: Codicon.pulse,
	help: localize('u3.mep.plbHyd.help', "Evaluates WNTR/EPANET floor residual pressures, static head limits, pipe velocities, and transfer pump flow/head/motor sizing."),
	secondaryActions: openMepSectionAction('plumbing', localize('u3.mep.plbHyd.openSec', "Open MEP Plumbing")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/plumbingReport', {
			projectRoot: ctx.project!.root.fsPath,
			designs: false,
		}));
		const hyd = asBag(raw.hydraulics);
		const storage = asBag(raw.storage);
		const p3Pump = asBag(hyd.pump);
		const p1Pump = asBag(storage.pump);
		const floors = asArray(hyd.floors).map(asBag);
		const checks = asArray(hyd.checks).map(asBag);

		const reqHead = num(hyd.requiredHead) ?? num(asBag(storage.heads).minResidualHead);
		const floorRows: DataPanelRow[] = floors.map(f => {
			const head = num(f.head) ?? 0;
			const req = num(f.required) ?? reqHead ?? 0;
			const ok = typeof f.pressureOk === 'boolean' ? f.pressureOk : head >= req;
			return {
				story: str(f.story),
				riser: str(f.riser, '–'),
				elevation: num(f.elevation) ?? 0,
				head,
				required: req,
				status: ok ? 'Pass' : 'Fail',
			};
		});

		const flowLpm = num(p3Pump.flow) !== undefined ? Number((num(p3Pump.flow)! * 60).toFixed(1)) : num(p1Pump.flow);
		const pumpRows: DataPanelRow[] = [
			...(flowLpm !== undefined ? [{ parameter: localize('u3.mep.plbHyd.pFlow', "Transfer Pump Flow"), value: String(flowLpm), unit: 'L/min' }] : []),
			...(num(p3Pump.tdh ?? p3Pump.head) !== undefined ? [{ parameter: localize('u3.mep.plbHyd.pHead', "Total Dynamic Head"), value: String(num(p3Pump.tdh ?? p3Pump.head)), unit: 'm' }] : []),
			...(num(p3Pump.shaftPower ?? p3Pump.power) !== undefined ? [{ parameter: localize('u3.mep.plbHyd.pShaft', "Shaft Power"), value: String(num(p3Pump.shaftPower ?? p3Pump.power)), unit: 'kW' }] : []),
			...(num(p3Pump.motor) !== undefined ? [{ parameter: localize('u3.mep.plbHyd.pMotor', "Standard Motor Rating"), value: String(num(p3Pump.motor)), unit: 'kW' }] : []),
			...(str(p3Pump.note || p1Pump.note) ? [{ parameter: localize('u3.mep.plbHyd.pNote', "Note"), value: str(p3Pump.note || p1Pump.note), unit: '' }] : []),
		];

		const checkRows: DataPanelRow[] = checks.map(c => ({
			name: str(c.name),
			demand: num(c.demand) ?? '–',
			capacity: num(c.capacity) ?? '–',
			unit: str(c.unit, '-'),
			status: c.ok === false ? 'Fail' : 'Pass',
			note: str(c.note, '–'),
		}));

		const lowFloors = floorRows.filter(r => r.status === 'Fail').length;
		return {
			metrics: [
				{ label: localize('u3.mep.plbHyd.mFloors', "Floors Checked"), value: String(floorRows.length) },
				{ label: localize('u3.mep.plbHyd.mLow', "Low-Pressure Floors"), value: String(lowFloors), tone: lowFloors ? 'fail' : 'ok' },
				{ label: localize('u3.mep.plbHyd.mReqHead', "Min Residual Head"), value: reqHead !== undefined ? `${reqHead.toFixed(1)} m` : '–' },
				{ label: localize('u3.mep.plbHyd.mPump', "Pump Flow"), value: flowLpm !== undefined ? `${flowLpm} L/min` : '–' },
			],
			tables: [
				{
					id: 'floors',
					title: localize('u3.mep.plbHyd.floorsTab', "Residual Head by Floor"),
					columns: [
						{ key: 'story', title: localize('u3.mep.plbHyd.colStory', "Story") },
						{ key: 'riser', title: localize('u3.mep.plbHyd.colRiser', "Riser") },
						{ key: 'elevation', title: localize('u3.mep.plbHyd.colElev', "Elevation [m]"), type: 'number', align: 'right' },
						{ key: 'head', title: localize('u3.mep.plbHyd.colHead', "Residual [m]"), type: 'number', align: 'right' },
						{ key: 'required', title: localize('u3.mep.plbHyd.colReq', "Required [m]"), type: 'number', align: 'right' },
						{ key: 'status', title: localize('u3.mep.plbHyd.colStatus', "Status"), type: 'status' },
					],
					rows: floorRows,
					emptyMessage: localize('u3.mep.plbHyd.noFloors', "No supply risers or overhead tank hydraulic network solved yet."),
				},
				{
					id: 'pump',
					title: localize('u3.mep.plbHyd.pumpTab', "Transfer Pump Sizing"),
					columns: [
						{ key: 'parameter', title: localize('u3.mep.plbHyd.colPParam', "Parameter") },
						{ key: 'value', title: localize('u3.mep.plbHyd.colPVal', "Value") },
						{ key: 'unit', title: localize('u3.mep.plbHyd.colPUnit', "Unit") },
					],
					rows: pumpRows,
				},
				{
					id: 'checks',
					title: localize('u3.mep.plbHyd.checksTab', "Hydraulic Checks"),
					columns: [
						{ key: 'name', title: localize('u3.mep.plbHyd.colCName', "Check") },
						{ key: 'demand', title: localize('u3.mep.plbHyd.colCDem', "Demand"), type: 'number', align: 'right' },
						{ key: 'capacity', title: localize('u3.mep.plbHyd.colCCap', "Limit"), type: 'number', align: 'right' },
						{ key: 'unit', title: localize('u3.mep.plbHyd.colCUnit', "Unit") },
						{ key: 'status', title: localize('u3.mep.plbHyd.colCStatus', "Status"), type: 'status' },
						{ key: 'note', title: localize('u3.mep.plbHyd.colCNote', "Note") },
					],
					rows: checkRows,
				},
			],
			notes: [...asStrings(hyd.notes), ...asStrings(raw.notes)],
			problems: [...asStrings(hyd.problems), ...asStrings(raw.problems)],
		};
	},
});
