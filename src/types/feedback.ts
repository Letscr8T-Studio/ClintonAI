/** One message from "Send feedback", with who sent it (founders console). */
export type FeedbackItem = {
  id: string;
  at: string;
  userId: string;
  email: string;
  name: string | null;
  message: string;
  page: string | null;
  via: string;
};
