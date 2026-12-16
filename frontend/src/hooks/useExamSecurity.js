
import { useEffect, useRef, useState } from "react";

const MAX_VIOLATIONS = 3;
const MAX_AWAY_TIME = 3000;

export default function useExamSecurity(onAutoSubmit) {
  const [violations, setViolations] = useState(0);
  const [warning, setWarning] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const violationsRef = useRef(0);
  const submittedRef = useRef(false);
  const hiddenAt = useRef(null);
  const timerRef = useRef(null);
  const onSubmitRef = useRef(onAutoSubmit);

  useEffect(() => {
    onSubmitRef.current = onAutoSubmit;
  }, [onAutoSubmit]);

  useEffect(() => {
    function submitExam(reason) {
      if (submittedRef.current) return;

      submittedRef.current = true;
      setSubmitted(true);
      setWarning(reason);

      clearTimeout(timerRef.current);
      onSubmitRef.current?.(reason);
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        if (submittedRef.current || hiddenAt.current !== null) return;

        hiddenAt.current = Date.now();

        timerRef.current = setTimeout(() => {
          if (document.hidden && !submittedRef.current) {
            submitExam("Away from exam for more than 3 seconds");
          }
        }, MAX_AWAY_TIME + 50);

      } else {
        if (hiddenAt.current === null || submittedRef.current) return;

        clearTimeout(timerRef.current);

        const awayTime = Date.now() - hiddenAt.current;
        hiddenAt.current = null;

        if (awayTime > MAX_AWAY_TIME) {
          submitExam("Time limit exceeded");
          return;
        }

        violationsRef.current += 1;

        const count = violationsRef.current;
        setViolations(count);

        if (count >= MAX_VIOLATIONS) {
          submitExam("Maximum tab switches exceeded");
        } else {
          setWarning(
            `Warning ${count}/${MAX_VIOLATIONS}: Do not leave the exam tab!`
          );
        }
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearTimeout(timerRef.current);
    };
  }, []);

  return {
    violations,
    warning,
    submitted
  };
}
