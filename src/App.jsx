import { ReactLenis } from 'lenis/react';
import AnniversaryWeekend from './AnniversaryWeekend.jsx';
import './App.css';

// Smooth wheel and programmatic scrolling on top of native scroll. Touch keeps
// the browser's own momentum (syncTouch off), and Lenis honors reduced motion.
const LENIS_OPTIONS = {
  autoRaf: true,
  lerp: 0.09,
  smoothWheel: true,
  smoothKeyboard: true,
  syncTouch: false,
};

function App() {
  return (
    <ReactLenis root options={LENIS_OPTIONS}>
      <AnniversaryWeekend />
    </ReactLenis>
  );
}

export default App;
