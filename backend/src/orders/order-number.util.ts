/** Indian financial year runs 1 April - 31 March. A date in Jan-Mar belongs to the FY that
 * started the previous April, e.g. 2027-02-10 -> FY "26_27". */
export function financialYearLabel(date: Date): string {
  const year = date.getFullYear();
  const startYear = date.getMonth() >= 3 ? year : year - 1; // getMonth() is 0-indexed; 3 = April
  const two = (n: number) => String(n % 100).padStart(2, '0');
  return `${two(startYear)}_${two(startYear + 1)}`;
}

/** e.g. financialYear "26_27", date 2026-09-13, seq 5 -> "Ord_26_27_20260913_005". */
export function formatOrderNumber(financialYear: string, date: Date, seq: number): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `Ord_${financialYear}_${y}${m}${d}_${String(seq).padStart(3, '0')}`;
}
