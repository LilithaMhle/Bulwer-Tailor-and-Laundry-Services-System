const url = 'https://xnxbkwzpxkcxoavnagls.supabase.co/rest/v1/orders?select=id&limit=1'
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhueGJrd3pweGtjeG9hdm5hZ2xzIiwicm9sZSI6InNlcnZpY2Vfcm9lIiwiaWF0IjoxNzc2NTkzMjU4LCJleHAiOjIwOTIxNjkyNTh9.9xF6VRZCYt3krlfOSnlZCxw4YD4orITV9vecnWemhKc'

const res = await fetch(url, {
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
  },
})
const text = await res.text()
console.log(res.status)
console.log(text)
