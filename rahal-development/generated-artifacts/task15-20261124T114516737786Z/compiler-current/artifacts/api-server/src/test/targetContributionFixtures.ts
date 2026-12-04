/** Additive seed-only wrapper. Never imports private records or loads artifacts. */
import { generateCandidateManifestFixtures } from "./candidateManifestFixtures";
import { contributionSemantics, domainDefinitions, targetDefinitions } from "../lib/healthTargetDefinitions";
import type { ContributionDeclaration, DependencyDeclaration, TargetReason } from "../lib/healthTargetContributions";

export function generateTargetContributionFixtures(stableSeed: number) {
  return generateCandidateManifestFixtures(stableSeed).map((fixture) => {
    const m = fixture.canonicalManifest;
    const domain = domainDefinitions[fixture.index % domainDefinitions.length];
    const target = targetDefinitions.find((t) => t.targetFamily === "observed_condition")!;
    const row = m.components[0];
    const id = `SEMANTIC_TEST_ONLY:${stableSeed}:${fixture.index}:contribution`;
    const declaration: ContributionDeclaration = {
      contributionId: id, contributionVersion: "contribution/1",
      targetId: target.targetId, targetVersion: target.targetVersion,
      domainId: domain.domainId, domainVersion: domain.domainVersion,
      reviewFamilyId: domain.includedComponentFamilies[0],
      manifestIdentity: { hash: fixture.manifestHash, manifestVersion: m.manifestVersion },
      generation: m.generation,
      context: { motorcycleId: m.motorcycle.id, configuration: m.configuration, scope: m.scope, effectiveAt: m.effectiveAt },
      source: { collection: "components", recordId: row?.id ?? "SEMANTIC_TEST_ONLY:absent_component", sourceClass: "component_record" },
      evidenceMeasurementState: { measurement: row?.measurement ?? "not_available", evidenceAuthority: "not_established" },
      eligibilityDecision: row?.eligibility ?? m.eligibility,
      lineage: { sourceIdentity: id, claimIdentity: id },
      role: "primary", primaryAttribution: id, assertion: "recorded_metadata",
      declarationBasis: "TRUSTED_INTERNAL_REVIEW_ONLY_NOT_AUTHORITY",
    };
    const dependencies: DependencyDeclaration[] = [{ contributionId: id, classification: "unknown", dependsOn: [] }];
    const expectedAbstentionReasons: TargetReason[] = ["TARGET_NOT_VALIDATED", "UNAPPROVED_DOMAIN_MAPPING", "UNKNOWN_DEPENDENCE"];
    return {
      ...fixture, targetFixtureVersion: "target-fixture/1" as const,
      targetDefinitions, domainDefinitions, contributionSemantics,
      contributionDeclarations: [declaration], dependencyDeclarations: dependencies, expectedAbstentionReasons,
    };
  });
}