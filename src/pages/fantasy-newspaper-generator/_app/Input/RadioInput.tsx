import './RadioInput.css';
import DiceButton from "../DiceButton/DiceButton.tsx";

type RadioOption<T> = {
  value: T;
  label: string;
};

type RadioInputProps<T extends string | number> = {
  label: string;
  name: string;
  options: RadioOption<T>[];
  value: T;
  onChange: (value: T) => void;
  onRandom?: () => void;
}

const RadioInput = <T extends string | number>({ label = '', name = '', options = [], value, onChange, onRandom }: RadioInputProps<T>) => {

  return (
    <fieldset className="radio-input">
      <legend className="radio-input__label">{label}</legend>
      <div className="radio-input__options">
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
              {option.label}
          </label>
        ))}
      </div>

      {onRandom && (
        <div className="radio-input__random">
          <DiceButton onClick={onRandom} />
        </div>
      )}
    </fieldset>
  );
}

export default RadioInput;
