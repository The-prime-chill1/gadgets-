import { useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'

const common = [
  { key: 'storage', label: 'Storage', placeholder: '256GB' },
  { key: 'ram', label: 'RAM', placeholder: '8GB' },
  { key: 'processor', label: 'Processor', placeholder: 'A18 Pro' },
  { key: 'graphics', label: 'Graphics', placeholder: 'Integrated graphics' },
  { key: 'compatibility', label: 'Compatibility', placeholder: 'USB-C devices' },
] as const

const productFields = [
  ...common,
  { key: 'display', label: 'Display', placeholder: '6.7-inch OLED' },
  { key: 'camera', label: 'Camera', placeholder: '48 MP main camera' },
  { key: 'battery', label: 'Battery', placeholder: '4,000 mAh' },
  { key: 'colour', label: 'Colour', placeholder: 'Midnight Blue' },
] as const

const variantFields = [
  ...common,
  { key: 'colour', label: 'Colour', placeholder: 'Midnight Blue' },
  { key: 'model', label: 'Model', placeholder: 'Model name or number' },
  { key: 'screen-size', label: 'Screen size', placeholder: '15.6 inches' },
] as const

const conditionFields = [
  { key: 'battery-health', label: 'Battery health', placeholder: '90%' },
  { key: 'cosmetic-condition', label: 'Cosmetic condition', placeholder: 'Light signs of use' },
  { key: 'physical-defects', label: 'Physical defects', placeholder: 'Small scratch on back' },
  { key: 'included-accessories', label: 'Included accessories', placeholder: 'Charging cable' },
  { key: 'warranty', label: 'Variant warranty', placeholder: 'Warranty details' },
] as const

type FieldName = 'specifications' | 'options'
type Field = { key: string; label: string; placeholder: string }

function normalizedKey(key: string) {
  const normalized = key.toLowerCase().trim().replace(/[\s_]+/g, '-')
  return normalized === 'color' ? 'colour' : normalized
}

export function readSpecificationFields(data: FormData, name: FieldName) {
  const keys = data.getAll(name + '-key')
  const values = data.getAll(name + '-value')
  const entries = new Map<string, string>()

  values.forEach((input, index) => {
    const value = String(input).trim()
    if (!value) return
    const key = String(keys[index] ?? '').trim()
    if (!key) throw new Error('Give each custom field a name.')
    if (entries.has(key)) throw new Error(`Use “${key}” only once in this section.`)
    entries.set(key, value)
  })

  return Object.fromEntries(entries)
}

export function SpecificationFields({ name, values = {} }: { name: FieldName; values?: Record<string, string> }) {
  const configuration = name === 'options'
  const fields = configuration ? variantFields : productFields
  const allFields = configuration ? [...fields, ...conditionFields] : fields
  const [initial] = useState(() => {
    const remaining = new Map(Object.entries(values))
    const known = new Map<string, string>()
    for (const field of allFields) {
      const storedKey = remaining.has(field.key)
        ? field.key
        : [...remaining.keys()].find(key => normalizedKey(key) === field.key)
      if (storedKey === undefined) continue
      known.set(field.key, remaining.get(storedKey)!)
      remaining.delete(storedKey)
    }
    return { known, custom: [...remaining].map(([key, value], id) => ({ id, key, value })) }
  })
  const [custom, setCustom] = useState(initial.custom)
  const nextId = useRef(initial.custom.length)

  const renderFields = (group: readonly Field[]) => <div className="form-grid">
    {group.map(field => <label key={field.key}>{field.label}
      <input type="hidden" name={name + '-key'} value={field.key} />
      <input type="text" name={name + '-value'} defaultValue={initial.known.get(field.key)} placeholder={field.placeholder} />
    </label>)}
  </div>

  return <fieldset className="admin-spec-fields">
    <legend>{configuration ? 'Variant configuration' : 'Product specifications'}</legend>
    <p>Fill in the values that apply to this {configuration ? 'variant' : 'product'}.</p>
    {renderFields(fields)}
    {configuration && <details className="admin-spec-details">
      <summary>Condition, accessories and warranty</summary>
      {renderFields(conditionFields)}
    </details>}
    {custom.map(({ id, key, value }) => <div className="admin-custom-spec" key={id}>
      <label>Field name<input name={name + '-key'} type="text" defaultValue={key} /></label>
      <label>Value<input name={name + '-value'} type="text" defaultValue={value} /></label>
      <button className="icon-button" type="button" aria-label="Remove custom field"
        onClick={() => setCustom(rows => rows.filter(row => row.id !== id))}><X size={16} /></button>
    </div>)}
    <button className="button subtle" type="button" onClick={() => {
      const id = nextId.current++
      setCustom(rows => [...rows, { id, key: '', value: '' }])
    }}><Plus size={16} /> Add custom field</button>
  </fieldset>
}
