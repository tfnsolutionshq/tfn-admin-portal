import { AnimatePresence, motion } from 'framer-motion';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { Ic } from '../Icon';

export function Overlays() {
  const { overlay, closeOverlays } = useOverlay();
  const { toasts } = useToast();

  return (
    <>
      <AnimatePresence>
        {overlay && (
          <>
            <motion.div
              key="scrim"
              className="scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeOverlays}
            />
            {overlay.type === 'drawer' ? (
              <motion.aside
                key="drawer"
                className={`drawer ${overlay.wide ? 'wide' : ''}`}
                role="dialog"
                aria-modal="true"
                aria-label={overlay.title}
                initial={{ x: 40, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 40, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="drw-h">
                  <h2>{overlay.title}</h2>
                  <button
                    type="button"
                    className="iconbtn"
                    onClick={closeOverlays}
                    aria-label="Close"
                  >
                    <Ic name="x" />
                  </button>
                </div>
                <div className="drw-b">{overlay.render()}</div>
              </motion.aside>
            ) : (
              <div key="modal-wrap" className="modal-wrap">
                <motion.div
                  className={`modal ${overlay.wide ? 'wide' : ''}`}
                  role="dialog"
                  aria-modal="true"
                  aria-label={overlay.title}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 16 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="drw-h">
                    <h2>{overlay.title}</h2>
                    <button
                      type="button"
                      className="iconbtn"
                      onClick={closeOverlays}
                      aria-label="Close"
                    >
                      <Ic name="x" />
                    </button>
                  </div>
                  <div className="mb">{overlay.render()}</div>
                </motion.div>
              </div>
            )}
          </>
        )}
      </AnimatePresence>

      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              className="toast"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
            >
              <Ic name={t.icon} />
              <span>{t.msg}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}

