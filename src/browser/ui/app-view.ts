import type { ScreenState, SessionPort } from '../session/ports';
import { h } from './dom';
import { PetCreationView } from './pet-creation-view';

interface RaceScreen {
  root: HTMLElement;
  render(view: Readonly<ScreenState>): void;
  clear(): void;
}

export function mount(app: HTMLElement, session: SessionPort, race: RaceScreen, mockMode: boolean, restart: () => void) {
  const editor = new PetCreationView({ session, mockMode });
  const sound = h('button', { type:'button', class:'btn btn-ghost sound', 'data-testid':'sound',
    onclick:()=>session.dispatch({kind:'sound',enabled:!session.read().commentary.sound}) });
  const mode=h('span',{class:'mock-label'});
  const header = h('header',{class:'topbar'},h('span',{class:'logo',text:'Draw & Dash'}),
    mockMode && h('span',{class:'badge badge-sun',text:'Mock AI'}),
    mode,sound);
  app.replaceChildren(header, editor.root, race.root);
  let racing = false;
  let exiting = false;
  const navigate = () => {
    if (racing) {
      if (location.hash !== '#race') {
        history.replaceState(null,'','#ready');
        session.dispatch({kind:'back'});
      }
    } else if (location.hash === '#race') {
      history.replaceState(null,'', session.read().phase === 'ready' ? '#ready' : '#start');
      editor.fromHash();
    } else editor.fromHash();
  };
  const visibility = () => {
    const s = session.read();
    if (!document.hidden && s.goAt !== undefined) session.advanceTo(performance.now()-s.goAt);
    session.dispatch({ kind:'visibility', hidden:document.hidden });
  };
  const exit = () => {
    exiting = true;
    session.dispatch({kind:'exit'});
  };
  const refresh = () => {
    const s = session.read();
    if (s.phase === 'closed') {
      unsubscribe();
      window.removeEventListener('hashchange',navigate);
      window.removeEventListener('pagehide',exit);
      document.removeEventListener('visibilitychange',visibility);
      race.clear();
      editor.dispose();
      app.classList.remove('on-track');
      app.replaceChildren();
      if (!exiting) restart();
      return;
    }
    const provider=s.commentary.mode==='mock'?'Mock commentary':s.commentary.mode==='live'?'AI commentary':'Commentary';
    const audio=s.commentary.voice==='unavailable'?'Voice unavailable':mockMode?'simulated audio':'browser voice';
    const status=provider+' · '+audio;
    if(mode.textContent!==status) mode.textContent=status;
    const label = s.commentary.sound ? 'Mute' : 'Sound on';
    if (sound.textContent !== label) sound.textContent = label;
    editor.receive();
    const active = s.phase !== 'ready' && s.phase !== 'creation';
    if (active && !racing) {
      racing = true;
      editor.suspend();
      history.pushState(null,'','#race');
      app.classList.add('on-track');
      window.scrollTo(0,0);
    } else if (!active && racing) {
      racing = false;
      race.clear();
      app.classList.remove('on-track');
      editor.resume();
    }
    race.root.hidden = !active;
    if (active) race.render(s);
  };
  const unsubscribe = session.subscribe(refresh);
  window.addEventListener('hashchange',navigate);
  window.addEventListener('pagehide',exit);
  document.addEventListener('visibilitychange',visibility);
  refresh();
}
