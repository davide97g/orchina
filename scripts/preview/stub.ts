// Stands in for Orca's frame API in the offline preview.
const snap = await (await fetch('./snapshot.json')).json()
;(globalThis as any).orca = {
  plugin: {
    request: async (name: string) => (name === 'orchina.projects' ? [{ id: 'p1', name: 'contexto' }, { id: 'p2', name: 'pixelish' }] : snap),
    on: () => ({ dispose() {} })
  }
}
const q = new URLSearchParams(location.search).get('mode')
if (q === 'card') {
  const { drawCard } = await import('../../view/extras')
  const cv = await drawCard(snap)
  cv.style.cssText = 'width:540px;display:block'
  document.body.style.margin = '0'
  document.body.append(cv)
  throw new Error('card only')
}
const mode = q === 'compact' ? 'compact' : 'big'
if (mode === 'compact') document.body.style.cssText = 'width:360px;outline:1px dashed #444'
const { mount } = await import('../../view/dashboard')
mount(document.body, mode)
