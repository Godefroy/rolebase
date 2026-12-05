import { yupResolver } from '@hookform/resolvers/yup'
import { FieldValues, Resolver } from 'react-hook-form'
import * as yup from 'yup'

// Resolver for a form whose yup schema validates only some of its fields.
// Since @hookform/resolvers v5, yupResolver types the whole form from the
// schema, while the other fields of our forms pass through unvalidated
// (yup keeps unknown keys). The form keeps its own Values type, as with
// resolvers v2.
export function yupFormResolver<Values extends FieldValues>(
  schema: yup.AnyObjectSchema
): Resolver<Values, any, Values> {
  return yupResolver(schema) as unknown as Resolver<Values, any, Values>
}
