import {createContext, useCallback, useContext, type ReactNode, useMemo} from 'react';
import { produce } from 'immer';
import { useLocalStorage } from 'usehooks-ts';
import {fillPlaceholders, findPlaceholders, type Placeholders} from './placeholders.ts';
import type {Layout} from "../state.ts";

type PlaceholdersContextValue = {
	placeholders: Placeholders;
	setPlaceholder: (name: string, value: string) => void;
	removePlaceholder: (name: string) => void;
	missingPlaceholders: string[];
	fill: (text: string) => string;
};

const PlaceholdersContext = createContext<PlaceholdersContextValue | null>(null);
type PlaceholdersProviderProps = {
	layout: Layout;
	children: ReactNode;
};
export const PlaceholdersProvider = ({ layout, children }: PlaceholdersProviderProps) => {
	// these are the manually added placeholders by the user (with a default value, of course). let's remember them.
	// {"TOWN": "Waterdeep"} --> [TOWN] in rendered content will be replaced by "Waterdeep"
	const [placeholders, setPlaceholders] = useLocalStorage<Placeholders>('fng:placeholders', { "TOWN": "Waterdeep" });

	// to figure out if we're missing some placeholders in our list, we have to get all used placeholder-like strings from the layout and check which ones are not in our list yet
	const missingPlaceholders = useMemo(() => {
		const allText = Object.values(layout).flat().flatMap(item => Object.values(item.content)).join('\n');
		return findPlaceholders(allText).filter(name => !(name in placeholders));
	}, [layout, placeholders]);

	const updatePlaceholders = useCallback((recipe: (draft: Placeholders) => void) => {
		setPlaceholders((placeholders) => produce(placeholders, recipe));
	}, [setPlaceholders]);

	const setPlaceholder = useCallback((name: string, value: string) => {
		updatePlaceholders((draft) => { draft[name] = value; });
	}, [updatePlaceholders]);

	const removePlaceholder = useCallback((name: string) => {
		updatePlaceholders((draft) => { delete draft[name]; });
	}, [updatePlaceholders]);

	const fill = useCallback((text: string) => fillPlaceholders(text, placeholders), [placeholders]);

	return (
		<PlaceholdersContext.Provider value={{ placeholders, setPlaceholder, removePlaceholder, missingPlaceholders, fill }}>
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
