import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useEditor, usePaper } from '../../state/EditorContext';
import { bugReport, mailLink } from '../../state/feedback';
import { downloadPaper } from '../../state/storage';
import './ErrorBoundary.css';

const REPORT_SUBJECT = 'Bug report: Fantasy Newspaper Generator';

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
	const { dispatch, canUndo, select, layout } = useEditor();

	// The last change is the most likely culprit: take it back and draw the paper again.
	const undoAndRetry = () => {
		dispatch({ type: 'undo' });
		select(null);
		onRetry();
	};

	return (
		<div className="crash ui" role="alert">
			<p className="crash-kicker">Error</p>
			<h1>The printing press jammed</h1>
			<p className="crash-report">
				Uh oh! Something went wrong. Your newspaper is saved locally, so reloading <strong>should</strong> be safe. You can also save a copy first to import later again.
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
			<p className="crash-report">
				Does this keep happening?{' '}
				<a href={mailLink(REPORT_SUBJECT, bugReport(error, paper, layout?.pages))}>Send me a bug report</a>
				. It
				opens an e-mail with the details already filled in. The more you tell me the easier it is to fix, ideally with a saved version of your paper, but I understand if that's a bit <i>too</i> personal.
			</p>
			<details>
				<summary>What happened (for bug reports)</summary>
				<pre>{error.stack ?? String(error)}</pre>
			</details>
		</div>
	);
}
