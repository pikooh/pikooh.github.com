import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useEditor, usePaper } from '../../state/EditorContext';
import { downloadPaper } from '../../state/storage';
import './ErrorBoundary.css';

/**
 * Catches a crash anywhere in the editor and shows a way out instead of a blank page.
 * It sits inside EditorProvider, so the paper (and its undo history) survives the crash.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
	state = { error: null as Error | null };

	static getDerivedStateFromError(error: Error) {
		return { error };
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		console.error('[newspaper] The editor crashed:', error, info.componentStack);
	}

	render() {
		const { error } = this.state;
		if (!error) return this.props.children;
		return <CrashScreen error={error} onRetry={() => this.setState({ error: null })} />;
	}
}

function CrashScreen({ error, onRetry }: { error: Error; onRetry: () => void }) {
	const paper = usePaper();
	const { dispatch, canUndo, select } = useEditor();

	// The last change is the most likely culprit: take it back and draw the paper again.
	const undoAndRetry = () => {
		dispatch({ type: 'undo' });
		select(null);
		onRetry();
	};

	return (
		<div className="crash ui" role="alert">
			<p className="crash-kicker">Stop the press!</p>
			<h1>The printing press jammed</h1>
			<p className="muted">
				Something went wrong while drawing the paper. Your edition is saved in this browser up to the last
				change, so reloading is safe. To be sure, save a copy first.
			</p>
			<div className="crash-actions">
				{canUndo && (
					<button type="button" className="primary" onClick={undoAndRetry}>
						Undo last change and try again
					</button>
				)}
				<button type="button" className={canUndo ? undefined : 'primary'} onClick={() => location.reload()}>
					Reload the page
				</button>
				<button type="button" onClick={() => downloadPaper(paper)}>
					Save file
				</button>
			</div>
			<details>
				<summary>What happened (for bug reports)</summary>
				<pre>{error.stack ?? String(error)}</pre>
			</details>
		</div>
	);
}
