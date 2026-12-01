// The big view: any `.orchina` file opens as the Orchina dashboard (the + menu creates one).
// The file's text is not used; the session only keeps Orca's editor contract.
import { mount } from '../view/dashboard'
import { start } from './sync'

mount(document.body, 'big')
start().catch(() => {})
