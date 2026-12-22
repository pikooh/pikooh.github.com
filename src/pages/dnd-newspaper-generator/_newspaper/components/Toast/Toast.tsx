import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useEditor } from '../../state/EditorContext';
import './Toast.css';

interface Message {
	text: string;
	undo: boolean;
	id: number;
}

const ToastContext = createContext<(text: string, opts?: { undo?: boolean }) => void>(() => {});

/** Shows short messages at the bottom of the screen, optionally with an Undo button. */
export function ToastProvider({ children }: { children: ReactNode }) {
	const { dispatch } = useEditor();
	const [message, setMessage] = useState<Message | null>(null);

	const show = useCallback((text: string, opts?: { undo?: boolean }) => {
		setMessage({ text, undo: !!opts?.undo, id: Date.now() });
	}, []);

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
					{message.undo && (
						<button
							type="button"
							onClick={() => {
								dispatch({ type: 'undo' });
								setMessage(null);
							}}
						>
							Undo
						</button>
					)}
				</div>
			)}
		</ToastContext.Provider>
	);
}

export const useToast = () => useContext(ToastContext);
