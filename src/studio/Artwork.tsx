import { flowImages, paletteVars, type Study, type Style } from './samples'

export function Artwork({ study, style }: { study: Study; style: Style }) {
  return (
    <span aria-hidden="true" className={'art art--' + style.key} style={paletteVars(study)}>
      {style.key === 'flow' && <img alt="" src={flowImages.get(study)} fetchPriority="high" />}
    </span>
  )
}
