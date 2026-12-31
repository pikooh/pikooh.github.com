import {usePlaceholders} from "./PlaceholdersContext.tsx";
import {useLocalStorage} from "usehooks-ts";

import './PlaceholderManager.css';

const PlaceholderManager = () => {
  const [showPlaceholders, setShowPlaceholders] = useLocalStorage<Boolean>('fng:placeholders:show', true);
  const { placeholders, missingPlaceholders, setPlaceholder, fill } = usePlaceholders();
  const showAlert = missingPlaceholders?.length > 0 || Object.values(placeholders).some(t => t.length === 0);

  return (
    <div className="placeholder-manager">
      <h2>
        Placeholders
        {showAlert && ("!!")}
        <button onClick={() => setShowPlaceholders(!showPlaceholders)}>toggle</button>
      </h2>

      {showPlaceholders && (
        <>

          <p>
            These placeholders will be replaced in the paper, so if you change it here once, it stays consistent.
          </p>
          <p>
            Example: <br/> "<b>[TOWN]</b> evacuated!" will become "<b>{fill("[TOWN]")}</b> evacuated!"
          </p>
          <p>
            {placeholders.hasOwnProperty("TOWN") && !placeholders["TOWN"] && (
              `(Well, actually you left "TOWN" empty, so it isn't replaced. Well done.)`
            )}
            {!placeholders.hasOwnProperty("TOWN") && (
              `(Well, actually you deleted "TOWN", so it isn't replaced. Well done.)`
            )}
          </p>
          <ul>
            {Object.entries(placeholders).map(([key, value]) => (
              <li key={key}>
                <PlaceholderItem variable={key} value={value} />
              </li>
            ))}
          </ul>

          {missingPlaceholders.length > 0 && (
            <>
              Missing:
              <ul>
                {missingPlaceholders.map((key) => (
                  <li key={key}>
                    <button onClick={() => setPlaceholder(key, "")}>{key}</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
};

type PlaceholderItemProps = {
  variable: string;
  value?: string;
}
const PlaceholderItem = ({variable, value = ""}: PlaceholderItemProps) => {
  const { setPlaceholder, removePlaceholder } = usePlaceholders();

  return (
    <div className="placeholder-manager__item">
      [{variable}]:
      <input value={value} onChange={(e) => setPlaceholder(variable, e.currentTarget.value)} />
      <button onClick={() => removePlaceholder(variable)}>X</button>
    </div>
  )
}

export default PlaceholderManager;
