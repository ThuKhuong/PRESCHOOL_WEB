import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Modal, Form, Input, message } from 'antd'
import { login } from '../../api/client'

export default function AppHeader() {
  const navigate = useNavigate()
  const [loggedIn, setLoggedIn] = useState(() => !!localStorage.getItem('token'))
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
  })
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    const handler = () => {
      setLoggedIn(!!localStorage.getItem('token'))
      try { setUser(JSON.parse(localStorage.getItem('user') || 'null')) } catch { setUser(null) }
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  const onLogin = async () => {
    try {
      const { email, password } = await form.validateFields()
      const res = await login(email, password)
      localStorage.setItem('token', res.token)
      localStorage.setItem('user', JSON.stringify(res.user))
      setLoggedIn(true)
      setUser(res.user)
      setOpen(false)
      form.resetFields()
      try { window.dispatchEvent(new Event('auth-changed')) } catch {}
      // Điều hướng theo vai trò
      if (res?.user?.role === 'teacher') {
        navigate('/teacher', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
      message.success('Đăng nhập thành công')
    } catch (err) {
      if (err?.errorFields) return
      message.error(err?.response?.data?.message || err.message || 'Đăng nhập thất bại')
    }
  }

  const onLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setLoggedIn(false)
    setUser(null)
    try { window.dispatchEvent(new Event('auth-changed')) } catch {}
    navigate('/', { replace: true })
    message.success('Đã đăng xuất')
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontWeight: 500, fontSize: 16 }}>
      {loggedIn ? (
        <>
          <span>{user?.name || user?.email || 'Đã đăng nhập'}</span>
          <Button size="small" onClick={onLogout}>Đăng xuất</Button>
        </>
      ) : (
        <>
          <span>Chưa đăng nhập</span>
          <Button size="small" type="primary" onClick={() => setOpen(true)}>Đăng nhập</Button>
        </>
      )}

      <Modal title="Đăng nhập" open={open} onOk={onLogin} onCancel={() => setOpen(false)} okText="Đăng nhập" cancelText="Hủy">
        <Form form={form} layout="vertical" initialValues={{ email: 'admin@example.com' }}>
          <Form.Item label="Email" name="email" rules={[{ required: true }]}> 
            <Input />
          </Form.Item>
          <Form.Item label="Mật khẩu" name="password" rules={[{ required: true }]}> 
            <Input.Password placeholder="Ví dụ: 123456" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
