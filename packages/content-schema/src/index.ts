// The content schema and the content checks on single items. The YAML reader
// is in `@kortklar/content-schema/files`.
export { checkItem, checkPackage } from './checks.ts';
export {
  contentLanguages,
  languageNames,
  originalLanguage,
  type ContentLanguage,
} from './languages.ts';
export { formatProblem, type ContentProblem } from './problems.ts';
export {
  againstOriginal,
  contentFileSchema,
  contentItemSchema,
  contentStates,
  packageSchema,
  questionSchema,
  roadSignSchema,
  theorySectionSchema,
  type AnswerOption,
  type ContentFile,
  type ContentFileInput,
  type ContentItem,
  type ContentPackage,
  type ContentState,
  type ExamFormat,
  type LocalizedText,
  type Origin,
  type Question,
  type QuestionMedia,
  type RoadSign,
  type SourceReference,
  type TheorySection,
  type VerificationRecord,
} from './schema.ts';
export { formatSourceReference } from './sources.ts';
export { validateContent, type ValidationResult } from './validate.ts';
