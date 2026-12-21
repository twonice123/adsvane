// Type the address by hand, box by box, for places the suggestions don't know.
// When any of these is filled in, it is saved instead of the search box above.
const FIELDS = [
  { key: "m_street", label: "Street address", ph: "12 Allen Avenue", ac: "address-line1", max: 120 },
  { key: "m_area", label: "Area / neighborhood", ph: "Ikeja", ac: "address-level3", max: 80 },
  { key: "m_city", label: "City", ph: "Lagos", ac: "address-level2", max: 80 },
  { key: "m_state", label: "State / region", ph: "Lagos State", ac: "address-level1", max: 60 },
  { key: "m_zip", label: "Postal code (optional)", ph: "100271", ac: "postal-code", max: 20 },
  { key: "m_country", label: "Country", ph: "Nigeria", ac: "country-name", max: 60 },
];

export default function ManualAddress({ idPrefix, kind = "fld" }: { idPrefix: string; kind?: "fld" | "ff" }) {
  return (
    <div className="man-addr">
      <p className="man-h">Or type your address yourself</p>
      {FIELDS.map((f) =>
        kind === "ff" ? (
          <label key={f.key} className="ff">
            <span>{f.label}</span>
            <input name={f.key} type="text" maxLength={f.max} autoComplete={f.ac} placeholder={f.ph} />
          </label>
        ) : (
          <div key={f.key} className="fld">
            <label htmlFor={`${idPrefix}-${f.key}`}>{f.label}</label>
            <input id={`${idPrefix}-${f.key}`} name={f.key} type="text" maxLength={f.max} autoComplete={f.ac} placeholder={f.ph} />
          </div>
        ),
      )}
    </div>
  );
}
