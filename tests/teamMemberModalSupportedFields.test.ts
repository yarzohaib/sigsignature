import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getTeamTemplateSupportedFields } from '../src/lib/team/supportedFields';
import type { Team } from '../src/types/team';

describe('Team Member Modal Dynamic Supported Fields & Template Bar Note Removal', () => {
  it('TeamTemplateBar no longer renders unlinked warning banner', () => {
    const templateBarPath = path.resolve(__dirname, '../src/components/team/TeamTemplateBar.tsx');
    const content = fs.readFileSync(templateBarPath, 'utf-8');

    // Verify unlinkedWarning and note banner were removed
    assert.strictEqual(content.includes('unlinkedWarning'), false, 'Should not contain unlinkedWarning');
    assert.strictEqual(content.includes('Note: Photo is not linked'), false, 'Should not contain Photo is not linked note');
    assert.strictEqual(content.includes('Edit in Studio'), false, 'Should not contain Edit in Studio button in warning banner');
  });

  it('MemberModal imports getTeamTemplateSupportedFields and hides unsupported sections', () => {
    const memberModalPath = path.resolve(__dirname, '../src/components/team/MemberModal.tsx');
    const content = fs.readFileSync(memberModalPath, 'utf-8');

    assert.strictEqual(
      content.includes('getTeamTemplateSupportedFields'),
      true,
      'MemberModal should import and call getTeamTemplateSupportedFields'
    );
    assert.strictEqual(
      content.includes('supportedFields.supportsPhoto'),
      true,
      'MemberModal should conditionally check supportsPhoto before rendering member photo section'
    );
    assert.strictEqual(
      content.includes('supportedFields.supportsSocials'),
      true,
      'MemberModal should conditionally check supportsSocials before rendering social links section'
    );
    assert.strictEqual(
      content.includes('supportedFields.supportsJobTitle') || content.includes('supportedFields.supportsPhone'),
      true,
      'MemberModal should conditionally check job title and phone support'
    );
  });

  it('getTeamTemplateSupportedFields correctly resolves Studio design fields', () => {
    // Studio design without photo or phone bind
    const studioTeamNoPhoto = {
      id: 'team-1',
      kind: 'studio',
      name: 'Studio Team',
      templateId: '',
      templateVersion: 1,
      memberLimit: 10,
      data: {
        canvas: { width: 600, height: 150 },
        elements: [
          { id: '1', type: 'text', text: 'Name', bind: 'name' },
          { id: '2', type: 'text', text: 'Title', bind: 'jobTitle' },
          { id: '3', type: 'image', url: 'static-logo.png' }, // unlinked image, no bind: 'photo'
        ],
      },
      members: [],
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    } as unknown as Team;

    const supported = getTeamTemplateSupportedFields(studioTeamNoPhoto);
    assert.strictEqual(supported.supportsName, true);
    assert.strictEqual(supported.supportsEmail, true);
    assert.strictEqual(supported.supportsJobTitle, true);
    assert.strictEqual(supported.supportsPhone, false);
    assert.strictEqual(supported.supportsPhoto, false);
    assert.strictEqual(supported.supportsSocials, false);

    // Studio design with photo and socials
    const studioTeamWithPhoto = {
      id: 'team-2',
      kind: 'studio',
      name: 'Studio Team 2',
      templateId: '',
      templateVersion: 1,
      memberLimit: 10,
      data: {
        canvas: { width: 600, height: 150 },
        elements: [
          { id: '1', type: 'text', text: 'Name', bind: 'name' },
          { id: '2', type: 'image', url: 'avatar.png', bind: 'photo' },
          { id: '3', type: 'social', platform: 'linkedin' },
        ],
      },
      members: [],
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    } as unknown as Team;

    const supported2 = getTeamTemplateSupportedFields(studioTeamWithPhoto);
    assert.strictEqual(supported2.supportsPhoto, true);
    assert.strictEqual(supported2.supportsSocials, true);
    assert.strictEqual(supported2.supportsJobTitle, false);
  });

  it('getTeamTemplateSupportedFields correctly resolves pre-made Template fields', () => {
    const templateTeam = {
      id: 'team-3',
      kind: 'template',
      name: 'Template Team',
      templateId: 'big-name',
      templateVersion: 1,
      memberLimit: 10,
      data: {},
      members: [],
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    } as unknown as Team;

    const supported = getTeamTemplateSupportedFields(templateTeam);
    assert.strictEqual(supported.supportsName, true);
    assert.strictEqual(supported.supportsEmail, true);
    // big-name template supports jobTitle and phone
    assert.strictEqual(supported.supportsJobTitle, true);
    assert.strictEqual(supported.supportsPhone, true);
  });
});
