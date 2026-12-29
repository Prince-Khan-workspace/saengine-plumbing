/*---------------------------------------------------------------------------------------------
 *  Copyright (c) SAEngine contributors. All rights reserved.
 *  Licensed under the AGPL-3.0-only license. See LICENSE in the repository root for license information.
 *--------------------------------------------------------------------------------------------*/

import './plumbingDataPanels.contribution.js';
import { Codicon } from '../../../../base/common/codicons.js';
import { localize2 } from '../../../../nls.js';
import { mayChange, thisProgram } from '../../../../platform/saengine/common/program.js';
import { registeredMepDisciplines } from './mepDisciplines.js';
import { registerMepEditorCommand } from './mepEditorCommands.js';

registeredMepDisciplines.add('plumbing');

registerMepEditorCommand('saengine.mep.editor.sizeTanks', localize2('mep.rib.sizeTanksTitle', "Size Plumbing Tanks"), Codicon.wand, e => e.sizeTanks());
registerMepEditorCommand('saengine.mep.editor.addDrain', localize2('mep.rib.addDrainTitle', "Add Roof Drain"), Codicon.arrowCircleDown, e => e.addDrain());
// The sleeves are the coordination's openings: SAEngine Plumbing has the command only while it may add them.
if (mayChange(thisProgram, 'mep', ['openings'])) {
	registerMepEditorCommand('saengine.mep.editor.riserSleeves', localize2('mep.rib.riserSleevesTitle', "Add Sleeves for Plumbing Risers"), Codicon.circleLargeOutline, e => e.addRiserSleeves());
}
