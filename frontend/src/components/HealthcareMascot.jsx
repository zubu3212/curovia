import React, { useEffect, useRef, useState } from 'react';
import { HeartPulse } from 'lucide-react';
import './HealthcareMascot.css';

const shellSlices = Array.from({ length: 17 }, (_, index) => {
  const depth = (index - 8) / 8 * .99;
  return { '--slice-depth': depth, '--slice-size': Math.sqrt(1 - depth ** 2) };
});

// Start fetching the renderer as soon as the landing page module is loaded.
const rendererModule = import('./mascotRenderer').catch(() => null);

function RoundedShell({ shape, children }) {
  return (
    <div className={`mascot-shell ${shape}`}>
      {shellSlices.map((slice, index) => <div className="mascot-slice" key={index} style={slice} />)}
      {shellSlices.filter((_, index) => index % 2 === 0).map((slice, index) => (
        <div className="mascot-slice mascot-slice-side" key={index} style={slice} />
      ))}
      {children}
    </div>
  );
}

export default function HealthcareMascot() {
  const turntable = useRef(null);
  const canvas = useRef(null);
  const drag = useRef(null);
  const interaction = useRef({ angle: 0, dragging: false });
  const [dragging, setDragging] = useState(false);
  const [renderMode, setRenderMode] = useState('loading');
  const [greeting, setGreeting] = useState(false);

  useEffect(() => {
    let active = true;
    let dispose;
    const surface = canvas.current;
    const useFallback = () => {
      dispose?.();
      dispose = undefined;
      if (active) {
        setRenderMode('fallback');
        setGreeting(false);
      }
    };
    surface.addEventListener('webglcontextlost', useFallback);
    rendererModule.then((module) => {
      if (!active) return;
      if (!module) {
        useFallback();
        return;
      }
      dispose = module.mountMascot(surface, interaction,
        () => { if (active) setRenderMode('canvas'); },
        (visible) => { if (active) setGreeting(visible); });
    }).catch(useFallback);
    return () => {
      active = false;
      surface.removeEventListener('webglcontextlost', useFallback);
      dispose?.();
    };
  }, []);

  const startDrag = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX };
    interaction.current.dragging = true;
    setDragging(true);
  };

  const moveDrag = (event) => {
    if (drag.current?.id !== event.pointerId) return;
    const movement = (event.clientX - drag.current.x) * .8;
    interaction.current.angle = (interaction.current.angle + movement) % 360;
    turntable.current?.style.setProperty('--drag-angle', `${interaction.current.angle}deg`);
    drag.current.x = event.clientX;
  };

  const endDrag = (event) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    interaction.current.dragging = false;
    setDragging(false);
  };

  return (
    <div className="care-mascot" aria-hidden="true" data-dragging={dragging}>
      <canvas className="mascot-render" ref={canvas} data-ready={renderMode === 'canvas'} />
      {greeting && <span className="mascot-greeting" lang="en">HI!</span>}
      {renderMode === 'fallback' && <div className="mascot-spin">
        <div className="mascot-turntable" ref={turntable}>
          <RoundedShell shape="mascot-neck" />
          <RoundedShell shape="mascot-ear mascot-left" />
          <RoundedShell shape="mascot-ear mascot-right" />
          <RoundedShell shape="mascot-face-frame" />
          <RoundedShell shape="mascot-head">
            <div className="mascot-visor">
              <i className="mascot-eye" /><i className="mascot-eye" />
              <i className="mascot-cheek mascot-cheek-left" />
              <i className="mascot-cheek mascot-cheek-right" />
              <i className="mascot-happy-smile" />
            </div>
            <i className="mascot-head-accent" />
          </RoundedShell>
          <RoundedShell shape="mascot-torso">
            <HeartPulse className="mascot-heartbeat" aria-hidden="true" />
          </RoundedShell>
          <RoundedShell shape="mascot-arm mascot-left" />
          <RoundedShell shape="mascot-arm mascot-right" />
          <RoundedShell shape="mascot-hand mascot-left" />
          <RoundedShell shape="mascot-hand mascot-right" />
        </div>
      </div>}
      <div className="mascot-drag-area" onPointerDown={startDrag} onPointerMove={moveDrag}
        onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag} />
    </div>
  );
}
