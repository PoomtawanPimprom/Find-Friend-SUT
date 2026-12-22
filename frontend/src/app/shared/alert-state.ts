const ALERT_DURATION_MS = 2000;

/** State of the alert box at the top of a page. */
export class AlertState {
  visible = false;
  message = '';

  /** Shows the message until `hide` is called. */
  show(message: string): void {
    this.message = message;
    this.visible = true;
  }

  /** Shows the message for a moment, then runs `onDone` and hides it. */
  flash(message: string, onDone?: () => void): void {
    this.show(message);
    setTimeout(() => {
      onDone?.();
      this.visible = false;
    }, ALERT_DURATION_MS);
  }

  hide(): void {
    this.message = '';
    this.visible = false;
  }
}
