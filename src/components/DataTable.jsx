// Generic accessible table primitive. Doubles as the text alternative for
// charts (ADD §10) and renders customer samples. Fully consumed in the
// dashboard phase.
export default function DataTable({ columns = [], rows = [], caption }) {
  if (columns.length === 0) return null;
  return (
    <table className="w-full border-collapse text-left text-sm">
      {caption && <caption className="sr-only">{caption}</caption>}
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={col} className="border-b border-border px-2 py-1 font-medium">
              {col}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((cell, cellIndex) => (
              <td key={cellIndex} className="border-b border-border px-2 py-1">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
