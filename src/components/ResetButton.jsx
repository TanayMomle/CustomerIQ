import { useAppState } from '../state/AppStateContext.jsx';
import { reset } from '../state/actions.js';
import Button from './Button.jsx';

export default function ResetButton({ children = 'Start over' }) {
  const { dispatch } = useAppState();
  return <Button onClick={() => dispatch(reset())}>{children}</Button>;
}
