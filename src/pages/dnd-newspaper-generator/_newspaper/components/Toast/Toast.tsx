import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useEditor } from '../../state/EditorContext';
import './Toast.css';

interface ToastOptions {
	/** Show an Undo button that undoes the last change to the paper. */
	undo?: boolean;
	/** Or a button that does something else (e.g. bring back a deleted edition). */
	action?: { label: string; run: () => void };
}

interface Message {
	text: string;
	action: { label: string; run: () => void } | null;
	/** Its button is "Undo": only valid until the next change (see below). */
	undo: boolean;
}

const ToastContext = createContext<(text: string, opts?: ToastOptions) => void>(() => {});

/** Shows short messages at the bottom of the screen, optionally with an Undo (or other) button. */
export function ToastProvider({ children }: { children: ReactNode }) {
	const { dispatch, undoTarget } = useEditor();
	const [message, setMessage] = useState<Message | null>(null);

	const show = useCallback(
		(text: string, opts?: ToastOptions) => {
			const action = opts?.action ?? (opts?.undo ? { label: 'Undo', run: () => dispatch({ type: 'undo' }) } : null);
			setMessage({ text, action, undo: !opts?.action && !!opts?.undo });
		},
		[dispatch],
	);

	// An Undo toast undoes "the last change", so once anything else is changed (or undone some other
	// way) it would undo the wrong thing: hide it then. `announced` is what Undo would bring back right
	// after the change the toast is about.
	const announced = useRef<unknown>(undefined);
	useEffect(() => {
		announced.current = message?.undo ? undoTarget : undefined;
		// eslint-disable-next-line react-hooks/exhaustive-deps -- only when a new message appears
	}, [message]);
	useEffect(() => {
		if (announced.current !== undefined && undoTarget !== announced.current) setMessage(null);
	}, [undoTarget]);

	useEffect(() => {
		if (!message) return;
		const timer = setTimeout(() => setMessage(null), 5000);
		return () => clearTimeout(timer);
	}, [message]);

	return (
		<ToastContext.Provider value={show}>
			{children}
			{message && (
				<div className="toast" role="status">
					<span>{message.text}</span>
					{message.action && (
						<button
							type="button"
							onClick={() => {
								message.action!.run();
								setMessage(null);
							}}
						>
							{message.action.label}
						</button>
					)}
				</div>
			)}
		</ToastContext.Provider>
	);
}

export const useToast = () => useContext(ToastContext);
