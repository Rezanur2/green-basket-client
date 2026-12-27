"use client"

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { authClient } from "@/lib/auth-client"
import { askAssistant, type Exchange } from "./assistant-api"

interface AssistantContextValue {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  draft: string
  setDraft: (value: string) => void
  exchanges: Exchange[]
  pending: string
  error: string
  loading: boolean
  send: (question: string) => Promise<void>
}

const AssistantContext = createContext<AssistantContextValue | null>(null)

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { data: session } = authClient.useSession()
  const userId = session?.user?.id ?? null
  const isCustomer = session?.user?.role === "CUSTOMER"
  const accountKey = userId && isCustomer ? userId : null

  const [previousAccount, setPreviousAccount] = useState(accountKey)
  const [isOpen, setIsOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [pending, setPending] = useState("")
  const [error, setError] = useState("")

  const activeRef = useRef(true)
  const requestRef = useRef<AbortController | null>(null)
  useLayoutEffect(() => {
    activeRef.current = true
    return () => {
      activeRef.current = false
      requestRef.current?.abort()
      requestRef.current = null
    }
  }, [accountKey])

  const loading = Boolean(pending && !error)

  const send = useCallback(
    async (question: string) => {
      const message = question.trim()
      if (!message || requestRef.current || !accountKey || !activeRef.current) {
        return
      }

      const controller = new AbortController()
      requestRef.current = controller

      setPending(message)
      if (question !== pending) {
        setDraft("")
      }
      setError("")

      try {
        const exchange = await askAssistant(
          message,
          exchanges,
          controller.signal
        )
        if (!activeRef.current || controller.signal.aborted) {
          return
        }
        setExchanges((previous) => [...previous, exchange])
        setPending("")
      } catch (cause) {
        if (activeRef.current && !controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to get an answer. Please retry."
          )
        }
      } finally {
        if (requestRef.current === controller) {
          requestRef.current = null
        }
      }
    },
    [accountKey, exchanges, pending]
  )

  // Reset only the conversation before children render under a different account.
  if (previousAccount !== accountKey) {
    setPreviousAccount(accountKey)
    setIsOpen(false)
    setDraft("")
    setExchanges([])
    setPending("")
    setError("")
  }

  return (
    <AssistantContext.Provider
      value={{
        isOpen,
        setIsOpen,
        draft,
        setDraft,
        exchanges,
        pending,
        error,
        loading,
        send,
      }}
    >
      {children}
    </AssistantContext.Provider>
  )
}

export function useAssistant() {
  const context = useContext(AssistantContext)
  if (!context) {
    throw new Error("useAssistant must be used within AssistantProvider")
  }
  return context
}
