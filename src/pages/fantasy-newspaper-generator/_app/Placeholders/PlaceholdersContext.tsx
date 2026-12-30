import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { produce } from 'immer';
import { useLocalStorage } from 'usehooks-ts';
import { fillPlaceholders, type Placeholders } from './placeholders.ts';

type PlaceholdersContextValue = {
	placeholders: Placeholders;
	setPlaceholder: (name: string, value: string) => void;
	removePlaceholder: (name: string) => void;
	addMissingPlaceholders: (names: string[]) => void;
	fill: (text: string) => string;
};

const PlaceholdersContext = createContext<PlaceholdersContextValue | null>(null);

export const PlaceholdersProvider = ({ children }: { children: ReactNode }) => {
	const [placeholders, setPlaceholders] = useLocalStorage<Placeholders>('fng:placeholders', {});

	const updatePlaceholders = useCallback((recipe: (draft: Placeholders) => void) => {
		setPlaceholders((placeholders) => produce(placeholders, recipe));
	}, [setPlaceholders]);

	const setPlaceholder = useCallback((name: string, value: string) => {
		updatePlaceholders((draft) => { draft[name] = value; });
	}, [updatePlaceholders]);

	const removePlaceholder = useCallback((name: string) => {
		updatePlaceholders((draft) => { delete draft[name]; });
	}, [updatePlaceholders]);

	const addMissingPlaceholders = useCallback((names: string[]) => {
		// Skip the write when nothing is missing: this runs every time an item on the page renders new text.
		if (names.every((name) => name in placeholders)) {
			return;
		}
		updatePlaceholders((draft) => {
			for (const name of names) {
				if (!(name in draft)) draft[name] = '';
			}
		});
	}, [placeholders, updatePlaceholders]);

	const fill = useCallback((text: string) => fillPlaceholders(text, placeholders), [placeholders]);

	return (
		<PlaceholdersContext.Provider value={{ placeholders, setPlaceholder, removePlaceholder, addMissingPlaceholders, fill }}>
			{children}
		</PlaceholdersContext.Provider>
	);
};

export const usePlaceholders = () => {
	const context = useContext(PlaceholdersContext);
	if (!context) {
		throw new Error('usePlaceholders() needs a <PlaceholdersProvider> around it');
	}
	return context;
};
