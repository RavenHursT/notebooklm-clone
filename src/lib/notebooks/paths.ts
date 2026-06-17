export const getNotebookSourcesPath = (notebookId: string) =>
  `/notebooks/${notebookId}/sources`;

export const getNotebookChatPath = (notebookId: string) =>
  `/notebooks/${notebookId}/chat`;

export const getNotebookStudioPath = (notebookId: string) =>
  `/notebooks/${notebookId}/studio`;

export const getNotebookWorkspacePath = (notebookId: string) =>
  getNotebookSourcesPath(notebookId);
