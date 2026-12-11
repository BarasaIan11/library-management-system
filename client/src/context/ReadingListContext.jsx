/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useAuth } from './AuthContext.jsx'

const ReadingListContext = createContext(null)
const GUEST_STORAGE_KEY = 'readingList:guest'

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
    case 'SET_LIST':
      return Array.isArray(action.payload) ? action.payload : []
    case 'MERGE_BOOKS': {
      const knownIds = new Set(state.map((book) => book.id))
      const additions = action.payload.filter((book) => {
        if (knownIds.has(book.id)) return false
        knownIds.add(book.id)
        return true
      })
      return additions.length > 0 ? [...state, ...additions] : state
    }
    default:
      return state
  }
}

export const reducer = readingListReducer

function storageKeyFor(userId) {
  return userId ? `readingList:user:${userId}` : GUEST_STORAGE_KEY
}

function readList(storageKey) {
  try {
    const savedList = window.localStorage.getItem(storageKey)
    if (!savedList) return []
    const parsedList = JSON.parse(savedList)
    return Array.isArray(parsedList) ? parsedList : []
  } catch {
    return []
  }
}

function getInitialState(storageKey, userId) {
  const savedList = readList(storageKey)
  if (!userId) return { list: savedList, mergedCount: 0, clearGuestList: false }

  const guestList = readList(GUEST_STORAGE_KEY)
  const knownIds = new Set(savedList.map((book) => book.id))
  const additions = guestList.filter((book) => {
    if (knownIds.has(book.id)) return false
    knownIds.add(book.id)
    return true
  })
  return {
    list: [...savedList, ...additions],
    mergedCount: additions.length,
    clearGuestList: guestList.length > 0,
  }
}

function saveList(storageKey, list) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function ReadingListProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const activeKey = storageKeyFor(userId)
  const [bootInfo] = useState(() => getInitialState(activeKey, userId))
  const [readingList, dispatch] = useReducer(
    readingListReducer,
    bootInfo,
    (initial) => initial.list,
  )
  const loadedKey = useRef(activeKey)
  const clearBootGuestList = useRef(bootInfo.clearGuestList)
  const [mergeNotice, dispatchMergeNotice] = useReducer((_current, next) => next, bootInfo.mergedCount)

  useEffect(() => {
    if (loadedKey.current !== activeKey) return
    saveList(activeKey, readingList)
  }, [readingList, activeKey])

  useEffect(() => {
    if (loadedKey.current === activeKey) {
      if (clearBootGuestList.current && userId) {
        if (saveList(activeKey, readingList)) {
          try {
            window.localStorage.removeItem(GUEST_STORAGE_KEY)
            clearBootGuestList.current = false
          } catch {
            // Keep the account's merged list even if the guest key cannot be removed.
          }
        }
      }
      return
    }

    if (userId) {
      const savedList = readList(activeKey)
      const guestList = loadedKey.current === GUEST_STORAGE_KEY ? readingList : readList(GUEST_STORAGE_KEY)
      const knownIds = new Set(savedList.map((book) => book.id))
      const additions = guestList.filter((book) => {
        if (knownIds.has(book.id)) return false
        knownIds.add(book.id)
        return true
      })
      const mergedList = [...savedList, ...additions]

      dispatch({ type: 'SET_LIST', payload: savedList })
      dispatch({ type: 'MERGE_BOOKS', payload: guestList })
      dispatchMergeNotice(additions.length)
      if (saveList(activeKey, mergedList)) {
        try {
          window.localStorage.removeItem(GUEST_STORAGE_KEY)
        } catch {
          // A later login can safely retry this idempotent merge.
        }
      }
    } else {
      dispatch({ type: 'SET_LIST', payload: readList(GUEST_STORAGE_KEY) })
      dispatchMergeNotice(0)
    }
    loadedKey.current = activeKey
  }, [activeKey, loadedKey, userId, readingList])

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: toSnapshot(book) })
  }, [])
  const removeBook = useCallback((id) => dispatch({ type: 'REMOVE_BOOK', payload: id }), [])
  const clearList = useCallback(() => dispatch({ type: 'CLEAR_LIST' }), [])
  const isInList = useCallback((id) => readingList.some((book) => book.id === id), [readingList])
  const dismissMergeNotice = useCallback(() => dispatchMergeNotice(0), [])

  const value = useMemo(() => ({
    readingList,
    dispatch,
    addBook,
    removeBook,
    clearList,
    isInList,
    count: readingList.length,
    mergeNotice,
    dismissMergeNotice,
  }), [readingList, addBook, removeBook, clearList, isInList, mergeNotice, dismissMergeNotice])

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
