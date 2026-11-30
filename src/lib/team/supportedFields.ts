import type { Team } from "@/types/team";
import { getStudioBoundFields } from "./boundFields";
import { getTemplateOptionalCapabilities } from "@/lib/templates/renderTemplateHtml";
import { teamHasSocialElement } from "./socials";

export interface TeamTemplateSupportedFields {
  supportsName: boolean;
  supportsJobTitle: boolean;
  supportsEmail: boolean;
  supportsPhone: boolean;
  supportsPhoto: boolean;
  supportsSocials: boolean;
}

/**
 * Dynamically resolves which fields are actually supported and rendered by the team's selected template.
 * - For "studio" templates, checks which dynamic fields have bindings (bind === "name" | "jobTitle" | "email" | "phone" | "photo")
 *   and whether the design contains social elements.
 * - For pre-made "template" signatures, uses template capability probes (e.g. supportsProfilePhoto) and element probes.
 */
export function getTeamTemplateSupportedFields(team: Team): TeamTemplateSupportedFields {
  if (!team) {
    return {
      supportsName: true,
      supportsJobTitle: true,
      supportsEmail: true,
      supportsPhone: true,
      supportsPhoto: true,
      supportsSocials: true,
    };
  }

  if (team.kind === "studio") {
    const bound = getStudioBoundFields(team.data);
    const hasSocials = teamHasSocialElement(team);

    return {
      // Name and Email are the core identity fields for a member
      supportsName: true,
      supportsEmail: true,
      supportsJobTitle: bound.jobTitle,
      supportsPhone: bound.phone,
      supportsPhoto: bound.photo,
      supportsSocials: hasSocials,
    };
  }

  // team.kind === "template"
  const templateCaps = getTemplateOptionalCapabilities(team.templateId, (team.data as any)?.layout);
  const hasSocials = teamHasSocialElement(team);

  return {
    supportsName: true,
    supportsEmail: true,
    supportsJobTitle: true,
    supportsPhone: true,
    supportsPhoto: templateCaps.supportsProfilePhoto,
    supportsSocials: hasSocials,
  };
}
