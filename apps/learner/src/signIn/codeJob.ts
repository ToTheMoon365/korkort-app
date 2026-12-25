/**
 * What the code from the email proves: the address of a sign-in (S02 and S03),
 * or a new address for the account (S25). Both take the same two steps, with
 * a few words of their own, so that a learner who has signed in knows the way.
 */
export type CodeJob = 'signIn' | 'changeEmail';
