# Production Principles

## 1. Purpose

This document defines the execution rules that must govern all future changes in this project. Its purpose is to prevent partial fixes, inconsistent updates, and silent product decisions.

## 2. Standard Execution Flow

Every change request must follow this sequence:

1. Assess impact scope first  
   Do not only look at the current screen or current component. First determine which pages, interactions, shared components, and documents are affected.

2. Search globally for related implementations  
   Search all relevant code, styles, copy, configuration, and documentation. Do not only edit the location shown in the latest screenshot.

3. Fix all same-class issues in one pass  
   If the issue belongs to a broader class of problems, fix every instance of that class instead of patching a single occurrence.

4. Sync `design.md`  
   If the change affects visual rules, interaction rules, component rules, or page structure rules, update `design.md` in the same pass.

5. Run residual checks and page validation  
   After the change, verify that no old implementation, old copy, or outdated interaction remains, and complete basic runtime validation.

6. Ask before deciding when ambiguity exists  
   If multiple reasonable implementations exist and the choice affects product decisions, interaction paths, information architecture, or design rules, ask the user before deciding.

## 3. Success Criteria

A change is considered successful only if all of the following are true:

- The impact scope was analyzed instead of only patching the visible issue.
- Related implementations were checked globally.
- Same-class issues were fixed in one pass.
- `design.md` was updated when the change affected design or interaction rules.
- Residual checks were completed.
- Basic runtime or syntax validation was completed.
- No stale component, stale copy, stale interaction, or stale style remains.

## 4. Failure Criteria

Any of the following counts as failure:

- Only a local instance was changed without checking equivalent locations.
- One page was updated, but shared components or other screens still retain the old implementation.
- A visual or interaction rule changed, but `design.md` was not updated.
- The user gave a clear standard, but the implementation did not cover the full scope.
- The implementation made a product decision without asking in an ambiguous case.
- Old copy, old native components, or old interaction logic still remain after the change.

## 5. Decision Rules

### 5.1 Cases That Can Be Executed Directly

The following can be executed without additional confirmation:

- The impact scope is clear and the design rule already exists.
- The change is a consistency fix within an already confirmed direction.
- The user has already given explicit requirements for style, interaction, or structure.

### 5.2 Cases That Require a User Decision

The following must be confirmed with the user before proceeding:

- There are two or more materially different interaction options.
- The change affects information architecture or navigation structure.
- The change alters the main user flow.
- The current `design.md` conflicts with the user's latest request.
- The requirement is incomplete and the target global rule cannot be determined safely.

## 6. Documentation Sync Rules

Update `design.md` whenever a change affects:

- navigation structure
- menu interaction
- component sizing
- component styling
- focus, hover, or click states
- hero section rules
- page layout rules
- the rule for replacing native components with custom components

If the change affects product scope, feature scope, or acceptance criteria, update the PRD in the same pass.

## 7. Post-Change Checklist

After every change, check at least the following:

- whether old implementations still remain
- whether stale wording still remains
- whether native components were fully replaced where required
- whether `design.md` needs to be updated
- whether the page still loads correctly
- whether the script or server still passes basic syntax checks
- whether the affected flows were actually tested before publishing the new version

## 8. Release Testing Rule

Every new published version must be tested before it is exposed as the current preview.

- If a change affects UI or interaction, run the relevant interaction and regression tests first.
- If a change affects shared flows such as navigation, editor, report, save, export, or menus, test those flows before publishing.
- A new asset version must not be treated as released until the affected paths have passed validation.

## 9. Execution Commitment

From the creation of this file onward, all future changes default to these rules unless the user explicitly overrides them.
