import { useState } from 'react'
import { Card, Form, Input, Button, Typography, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { login } from '../api/client'

export default function Login() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const onFinish = async () => {
    try {
      setLoading(true)
      const { email, password } = await form.validateFields()
      const res = await login(email, password)
      localStorage.setItem('token', res.token)
      localStorage.setItem('user', JSON.stringify(res.user))
      try { window.dispatchEvent(new Event('auth-changed')) } catch {}
      message.success('Đăng nhập thành công')
      if (res?.user?.role === 'teacher') navigate('/teacher', { replace: true })
      else navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err?.errorFields) return
      message.error(err?.response?.data?.message || err.message || 'Đăng nhập thất bại')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', background: '#f5f6fa' }}>
      <Card title="Đăng nhập hệ thống" style={{ width: 380 }}>
        <Typography.Paragraph>Vui lòng đăng nhập để tiếp tục.</Typography.Paragraph>
        <Form form={form} layout="vertical" initialValues={{ email: '' }} onFinish={onFinish}>
          <Form.Item label="Email" name="email" rules={[{ required: true, message: 'Nhập email' }]}> 
            <Input placeholder="Ví dụ: admin@example.com" autoFocus />
          </Form.Item>
          <Form.Item label="Mật khẩu" name="password" rules={[{ required: true, message: 'Nhập mật khẩu' }]}> 
            <Input.Password placeholder="Ví dụ: 123456" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>Đăng nhập</Button>
        </Form>
      </Card>
    </div>
  )
}