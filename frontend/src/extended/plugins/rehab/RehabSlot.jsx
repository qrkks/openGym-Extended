import { Row, Switch } from '../../../components/ui.jsx'
import { t } from '../../../lib/i18n.js'
import { asRehabSlot, isRehabSlot, withoutRehab } from './slots.js'

export function RehabSlot({ draft, id, onChange, editable }) {
  const enabled = isRehabSlot(draft, id)
  if (!enabled && !editable) return null
  return <div className="list" style={{ marginBottom: 12 }}>
    <Row icon="heart" title={t('rehab')} subtitle={t('Don’t count for progression')}>
      {editable && <Switch aria-label={t('rehab')} checked={enabled}
        onChange={on => onChange(current => on ? asRehabSlot({ ...current, id }) : withoutRehab(current))} />}
    </Row>
  </div>
}
