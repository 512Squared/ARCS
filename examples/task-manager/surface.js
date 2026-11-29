import { createCommandSurface } from '../../src/index.js';

export const contracts = {
  create_task: {
    summary: 'Add a task with a short title. Returns the new task and its ID.',
    effect: 'write',
    status: 'active',
    modelFacing: true,
    inputSchema: {
      type: 'object',
      properties: { title: { type: 'string', minLength: 1, maxLength: 120, pattern: '\\S' } },
      required: ['title'],
      additionalProperties: false
    }
  },
  list_tasks: {
    summary: 'List all tasks and their completion status.',
    effect: 'read',
    status: 'active',
    modelFacing: true,
    inputSchema: { type: 'object', additionalProperties: false }
  },
  complete_task: {
    summary: 'Mark an existing task complete by ID. Returns null if the ID is absent.',
    effect: 'write',
    status: 'active',
    modelFacing: true,
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'integer', minimum: 1 } },
      required: ['id'],
      additionalProperties: false
    }
  },
  count_tasks: {
    summary: 'Return the number of tasks. Used by the software client.',
    effect: 'read',
    status: 'active',
    modelFacing: false,
    inputSchema: { type: 'object', additionalProperties: false }
  }
};

export function makeHandlers() {
  const tasks = new Map();
  let nextId = 1;

  return {
    create_task({ context }) {
      const task = { id: nextId++, title: context.title, completed: false };
      tasks.set(task.id, task);
      return { ...task };
    },
    list_tasks() {
      return Array.from(tasks.values(), task => ({ ...task }));
    },
    complete_task({ context }) {
      const task = tasks.get(context.id);
      if (!task) return null;
      task.completed = true;
      return { ...task };
    },
    count_tasks() {
      return { count: tasks.size };
    }
  };
}

export function createTaskSurface() {
  return createCommandSurface({
    contracts,
    handlers: makeHandlers(),
    authorize: ({ effect }, caller) => caller?.role === 'editor'
      || (caller?.role === 'reader' && effect === 'read')
  });
}
