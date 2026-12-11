export default function getErrorMessage(error) {
  if (!error?.response) {
    return 'Network error, is the server running?'
  }

  const message = error.response.data?.message
  if (Array.isArray(message) && message.length > 0) {
    return message.join('. ')
  }
  if (typeof message === 'string' && message.trim()) {
    return message
  }
  return 'Something went wrong. Please try again.'
}
