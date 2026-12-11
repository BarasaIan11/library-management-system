/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react'

const ReadingListContext = createContext(null)
const STORAGE_KEY = 'readingList'

export const initialReadingListState = []

export function toSnapshot(book) {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    coverUrl: book.coverUrl ?? null,
    genre: { id: book.genre.id, name: book.genre.name },
    availableCopies: book.availableCopies,
    totalCopies: book.totalCopies,
  }
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      return state.some((book) => book.id === action.payload.id)
        ? state
        : [...state, action.payload]
    case 'REMOVE_BOOK':
      return state.filter((book) => book.id !== action.payload)
    case 'CLEAR_LIST':
      return []
    default:
      return state
  }
}

function restoreReadingList() {
  try {
    const savedList = window.localStorage.getItem(STORAGE_KEY)
    if (!savedList) return []
    const parsedList = JSON.parse(savedList)
    return Array.isArray(parsedList) ? parsedList : []
  } catch {
    return []
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(
    readingListReducer,
    initialReadingListState,
    restoreReadingList,
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(readingList))
    } catch {
      // Browsers may disable storage or run out of space; the in-memory list still works.
    }
  }, [readingList])

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: toSnapshot(book) })
  }, [])
  const removeBook = useCallback((id) => dispatch({ type: 'REMOVE_BOOK', payload: id }), [])
  const clearList = useCallback(() => dispatch({ type: 'CLEAR_LIST' }), [])
  const isInList = useCallback((id) => readingList.some((book) => book.id === id), [readingList])

  const value = useMemo(() => ({
    readingList,
    dispatch,
    addBook,
    removeBook,
    clearList,
    isInList,
    count: readingList.length,
  }), [readingList, addBook, removeBook, clearList, isInList])

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReadingList() {
  const context = useContext(ReadingListContext)
  if (!context) {
    throw new Error('useReadingList must be used within a ReadingListProvider')
  }
  return context
}

export default initialReadingListState
