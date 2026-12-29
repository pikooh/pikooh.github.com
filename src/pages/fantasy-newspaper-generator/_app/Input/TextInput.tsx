import './TextInput.css';
import DiceButton from "../DiceButton/DiceButton.tsx";

type TextInputProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onRandom?: () => void;
}

const TextInput = ({ label = '', value = '', onChange, onRandom }: TextInputProps) => {

  return (
    <label className="text-input">
      {label}
      <input
        className="text-input__input"
        value={value} onChange={e => onChange(e.target.value)}
      />
      {onRandom && (
        <div className="text-input__random">
          <DiceButton onClick={onRandom} />
        </div>
      )}
    </label>
  );
}

export default TextInput;
