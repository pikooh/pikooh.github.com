import './DiceButton.css';

type DiceButtonProps = {
  onClick: () => void;
}

const DiceButton = ({ onClick }: DiceButtonProps) => {

  return (
    <button className="dice-button" onClick={onClick}>🎲</button>
  );
}

export default DiceButton;
