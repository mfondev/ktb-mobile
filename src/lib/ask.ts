import { type Href, router } from 'expo-router';
import { create } from 'zustand';

interface Asked<Question, Answer> {
  question: Question;
  answer: (answer: Answer) => void;
}
/**
 * Lets a screen ask something in a sheet and get the answer back. A sheet is a route, and a route can only be
 * given text, so the question and the way back live here.
 */
export function createAsk<Question, Answer>(href: Href) {
  const useAsked = create<{ asked: Asked<Question, Answer> | null }>(() => ({ asked: null }));
  return {
    ask: (question: Question, answer: (answer: Answer) => void): void => {
      useAsked.setState({ asked: { question, answer } });
      router.push(href);
    },
    /** For the sheet. Null when someone opened its address without a question. */
    useAsked: (): Asked<Question, Answer> | null => useAsked((state) => state.asked),
  };
}
