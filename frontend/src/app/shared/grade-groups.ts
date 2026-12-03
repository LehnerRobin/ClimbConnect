import { GradeGroup } from '../../services/areas.service';

/**
 * Kurzer Text für Screenreader und Tooltips (#360), z. B. "5er: 3, 6er: 12, 7er: 4".
 * Die Bereiche sind französisch (5er = 5a bis 5c+).
 */
export function gradeGroupsLabel(groups: GradeGroup[]): string {
  return groups.map(g => `${g.group}er: ${g.count}`).join(', ');
}
