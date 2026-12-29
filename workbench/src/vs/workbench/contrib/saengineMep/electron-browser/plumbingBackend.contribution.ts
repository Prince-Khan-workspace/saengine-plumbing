/*---------------------------------------------------------------------------------------------
 *  Copyright (c) SAEngine contributors. All rights reserved.
 *  Licensed under the AGPL-3.0-only license. See LICENSE in the repository root for license information.
 *--------------------------------------------------------------------------------------------*/

import { CommandsRegistry } from '../../../../platform/commands/common/commands.js';
import { IFemSolverService } from '../../../../platform/saengine/common/femSolver.js';
import { resolvePython } from '../../saengineProject/electron-browser/pythonRuntime.js';
import { IMepCommandArgs, problemsOrResult } from '../../saengineProject/electron-browser/engineRequests.js';

/**
 * Part 7 plumbing (BNBC 2020 Part 8): the report (sizing, the tanks' design, the hydraulics, the
 * missing sleeves), the tanks and sleeves SAEngine proposes, and Table 8.5.1's occupancies.
 * Internal: the MEP editor's Plumbing view and Run All call them by id.
 */
CommandsRegistry.registerCommand('saengine.plumbing.report', async (accessor, args: IMepCommandArgs & { designs?: boolean | 'cached' }) => {
	const python = resolvePython(accessor);
	return problemsOrResult(await accessor.get(IFemSolverService).plumbingReport(python, args.projectRoot, args.mepText, args.designs), ['demand', 'checks']);
});

CommandsRegistry.registerCommand('saengine.plumbing.sizeTanks', async (accessor, args: IMepCommandArgs) => {
	const python = resolvePython(accessor);
	return problemsOrResult(await accessor.get(IFemSolverService).plumbingSizeTanks(python, args.projectRoot, args.mepText), ['tanks']);
});

CommandsRegistry.registerCommand('saengine.plumbing.sleeves', async (accessor, args: IMepCommandArgs) => {
	const python = resolvePython(accessor);
	return problemsOrResult(await accessor.get(IFemSolverService).plumbingSleeves(python, args.projectRoot, args.mepText), ['openings']);
});

CommandsRegistry.registerCommand('saengine.plumbing.occupancies', async accessor => {
	const python = resolvePython(accessor);
	return accessor.get(IFemSolverService).plumbingOccupancies(python);
});
