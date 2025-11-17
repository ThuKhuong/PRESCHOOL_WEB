import { useEffect, useMemo, useState } from 'react'
import { Table, Select, Space, Button, Modal, Form, Input, Tag, message, Typography } from 'antd'
import { fetchUsers, createUser, disableUser, login, deleteUserHard, setUserStatus, updateUser } from '../api/client'
import { EditOutlined, LockOutlined, UnlockOutlined, DeleteOutlined } from '@ant-design/icons'

const roleOptions = [
  { label: 'Tất cả', value: '' },
  { label: 'Phụ huynh', value: 'parent' },
  { label: 'Giáo viên', value: 'teacher' },
  { label: 'Quản trị', value: 'admin' },
  { label: 'Kế toán', value: 'accountant' },
]

export default function Users() {
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [role, setRole] = useState('')
  const [loading, setLoading] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm] = Form.useForm()
  const [editForm] = Form.useForm()
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const [me, setMe] = useState(() => {
    const token = localStorage.getItem('token')
    let user = null
    try { user = JSON.parse(localStorage.getItem('user') || 'null') } catch { user = null }
    return token ? { ...user, token } : null
  })
  const [loggedIn, setLoggedIn] = useState(() => !!localStorage.getItem('token'))
  const isAdmin = !!me && me.role === 'admin'

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetchUsers({ page, limit, role: role || undefined })
      setData(res.data)
      setTotal(res.total)
    } catch (e) {
      message.error('Không thể tải danh sách người dùng')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, role])

  useEffect(() => {
    const handler = () => {
      const token = localStorage.getItem('token')
      setLoggedIn(!!token)
      try { setMe(token ? { ...(JSON.parse(localStorage.getItem('user') || 'null')), token } : null) } catch { setMe(token ? { token } : null) }
    }
    window.addEventListener('storage', handler)
    window.addEventListener('auth-changed', handler)
    return () => {
      window.removeEventListener('storage', handler)
      window.removeEventListener('auth-changed', handler)
    }
  }, [])

  const handleDisable = async (id) => {
    try {
      await disableUser(id)
      message.success('Đã vô hiệu hóa người dùng')
      load()
    } catch (e) {
      message.error(e?.response?.data?.message || 'Không thể vô hiệu hóa')
    }
  }

  const columns = useMemo(() => [
    {
      title: 'Tên',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      render: (role) => {
        const map = {
          parent: { color: 'green', text: 'Phụ huynh' },
          teacher: { color: 'blue', text: 'Giáo viên' },
          admin: { color: 'gold', text: 'Quản trị' },
          accountant: { color: 'purple', text: 'Kế toán' },
        }
        const m = map[role] || { color: 'default', text: role }
        return <Tag color={m.color}>{m.text}</Tag>
      },
    },
    {
      title: 'SĐT',
      dataIndex: 'phone',
      key: 'phone',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (status === 1 ? <Tag color="blue">Active</Tag> : <Tag color="default">Inactive</Tag>),
    },
    {
      title: 'Tạo lúc',
      dataIndex: 'created_at',
      key: 'created_at',
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Space>
          {isAdmin && (
            <>
              <Button size="small" icon={<EditOutlined />} onClick={() => {
                setEditing(record)
                setEditOpen(true)
                editForm.setFieldsValue({
                  email: record.email,
                  role: record.role,
                  name: record.name,
                  phone: record.phone,
                  status: record.status,
                })
              }}>
                Sửa
              </Button>
              {record.status === 1 ? (
                <Button size="small" icon={<LockOutlined />} onClick={() => onToggleStatus(record.id, 0)}>Khóa</Button>
              ) : (
                <Button size="small" type="dashed" icon={<UnlockOutlined />} onClick={() => onToggleStatus(record.id, 1)}>Mở khóa</Button>
              )}
              <Button danger size="small" icon={<DeleteOutlined />} onClick={() => onDeleteUser(record.id)}>Xóa</Button>
            </>
          )}
        </Space>
      ),
    },
  ], [isAdmin])

  const onCreateUser = async () => {
    try {
      const values = await createForm.validateFields()
      const payload = { ...values, status: 1 }
      const res = await createUser(payload)
      message.success(`Tạo thành công: ${res.email}`)
      setCreateOpen(false)
      createForm.resetFields()
      load()
    } catch (e) {
      if (e?.errorFields) return // validation error
      message.error(e?.response?.data?.message || 'Không thể tạo người dùng')
    }
  }

  const onToggleStatus = async (id, status) => {
    try {
      await setUserStatus(id, status)
      message.success(status === 1 ? 'Đã mở khóa người dùng' : 'Đã khóa người dùng')
      load()
    } catch (e) {
      message.error(e?.response?.data?.message || 'Không thể thay đổi trạng thái')
    }
  }

  const onDeleteUser = async (id) => {
    Modal.confirm({
      title: 'Xóa người dùng?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okButtonProps: { danger: true },
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await deleteUserHard(id)
          message.success('Đã xóa người dùng')
          load()
        } catch (e) {
          message.error(e?.response?.data?.message || 'Không thể xóa người dùng')
        }
      },
    })
  }

  const onEditUser = async () => {
    try {
      const values = await editForm.validateFields()
      const payload = { ...values }
      if (!payload.password) delete payload.password
      const res = await updateUser(editing.id, payload)
      message.success(`Đã cập nhật: ${res.email}`)
      setEditOpen(false)
      setEditing(null)
      editForm.resetFields()
      load()
    } catch (e) {
      if (e?.errorFields) return
      message.error(e?.response?.data?.message || 'Không thể cập nhật người dùng')
    }
  }

  const onLogin = async (values) => {
    try {
      const res = await login(values.email, values.password)
      localStorage.setItem('token', res.token)
      localStorage.setItem('user', JSON.stringify(res.user))
      setMe({ ...res.user, token: res.token })
      setLoggedIn(true)
      message.success('Đăng nhập thành công')
    } catch (e) {
      message.error(e?.response?.data?.message || 'Đăng nhập thất bại')
    }
  }

  return (
    <div>
      <Typography.Title level={3}>Quản lý Người dùng & Phân quyền</Typography.Title>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select
          style={{ width: 220 }}
          value={role}
          options={roleOptions}
          onChange={(v) => setRole(v)}
          placeholder="Lọc theo vai trò"
        />
        {isAdmin && (
          <Button type="primary" onClick={() => setCreateOpen(true)}>
            Tạo người dùng
          </Button>
        )}
      </Space>

      {!loggedIn && (
        <div style={{ marginBottom: 24, border: '1px solid #eee', padding: 16, borderRadius: 8 }}>
          <Typography.Text strong>Đăng nhập Admin để tạo/xóa người dùng</Typography.Text>
          <Form
            layout="inline"
            onFinish={onLogin}
            initialValues={{ email: 'admin@example.com', password: 'admin@123' }}
            style={{ marginTop: 12 }}
          >
            <Form.Item name="email" rules={[{ required: true, message: 'Nhập email' }]}>
              <Input placeholder="Email admin" style={{ width: 220 }} />
            </Form.Item>
            <Form.Item name="password" rules={[{ required: true, message: 'Nhập mật khẩu' }]}>
              <Input.Password placeholder="Mật khẩu" style={{ width: 180 }} />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit">Đăng nhập</Button>
            </Form.Item>
          </Form>
        </div>
      )}

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={data}
        pagination={{ current: page, pageSize: limit, total, onChange: (p, ps) => { setPage(p); setLimit(ps) } }}
      />

      <Modal
        title="Tạo người dùng"
        open={createOpen}
        onOk={onCreateUser}
        onCancel={() => setCreateOpen(false)}
        okText="Tạo"
        cancelText="Hủy"
      >
        <Form form={createForm} layout="vertical">
          <Form.Item label="Email" name="email" rules={[{ required: true }, { type: 'email', message: 'Email không hợp lệ' }]}>
            <Input placeholder="user@example.com" />
          </Form.Item>
          <Form.Item label="Mật khẩu" name="password" rules={[{ required: true, min: 6 }]}>
            <Input.Password placeholder="Ít nhất 6 ký tự" />
          </Form.Item>
          <Form.Item label="Vai trò" name="role" rules={[{ required: true }]}> 
            <Select
              options={roleOptions.filter((r) => r.value !== '')}
              placeholder="Chọn vai trò"
            />
          </Form.Item>
          <Form.Item label="Tên đầy đủ" name="name" rules={[{ required: true }]}> 
            <Input placeholder="Họ và tên" />
          </Form.Item>
          <Form.Item label="Số điện thoại" name="phone" rules={[{ required: true }]}> 
            <Input placeholder="+84 ..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`Sửa người dùng${editing ? `: ${editing.email}` : ''}`}
        open={editOpen}
        onOk={onEditUser}
        onCancel={() => { setEditOpen(false); setEditing(null); }}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={editForm} layout="vertical">
          <Form.Item label="Email" name="email" rules={[{ required: true }, { type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Mật khẩu (để trống nếu không đổi)" name="password">
            <Input.Password placeholder="Nhập để thay đổi mật khẩu" />
          </Form.Item>
          <Form.Item label="Vai trò" name="role" rules={[{ required: true }]}> 
            <Select
              options={roleOptions.filter((r) => r.value !== '')}
              placeholder="Chọn vai trò"
            />
          </Form.Item>
          <Form.Item label="Tên đầy đủ" name="name" rules={[{ required: true }]}> 
            <Input />
          </Form.Item>
          <Form.Item label="Số điện thoại" name="phone" rules={[{ required: true }]}> 
            <Input />
          </Form.Item>
          <Form.Item label="Trạng thái" name="status" rules={[{ required: true }]}> 
            <Select options={[{label:'Active', value:1}, {label:'Inactive', value:0}]} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
