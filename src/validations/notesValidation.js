import { isValidObjectId } from 'mongoose';
import { Joi, Segments } from 'celebrate';
import { TAGS } from '../constants/tags.js';

export const getAllNotesSchema = {
  [Segments.QUERY]: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    perPage: Joi.number().integer().min(5).max(20).default(10),
    tag: Joi.string().valid(...TAGS),
    search: Joi.string().allow(''),
  }),
};

const noteIdParamsSchema = Joi.object({
  noteId: Joi.string()
    .custom((value, helpers) =>
      isValidObjectId(value) ? value : helpers.error('any.invalid'),
    )
    .required(),
});

export const noteIdSchema = {
  [Segments.PARAMS]: noteIdParamsSchema,
};

const noteBodySchema = Joi.object({
  title: Joi.string().min(1),
  content: Joi.string().allow(''),
  tag: Joi.string().valid(...TAGS),
});

export const createNoteSchema = {
  [Segments.BODY]: noteBodySchema.fork(['title'], (field) =>
    field.required(),
  ),
};

export const updateNoteSchema = {
  ...noteIdSchema,
  [Segments.BODY]: noteBodySchema.or('title', 'content', 'tag'),
};
