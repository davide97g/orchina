// Stands in for Orca's frame API in the offline preview.
const snap = await (await fetch('./snapshot.json')).json()
;(globalThis as any).orca = {
  plugin: {
    request: async () => snap,
    on: () => ({ dispose() {} })
  }
}
const mode = new URLSearchParams(location.search).get('mode') === 'compact' ? 'compact' : 'big'
if (mode === 'compact') document.body.style.cssText = 'width:360px;outline:1px dashed #444'
const { mount } = await import('../../view/dashboard')
mount(document.body, mode)
