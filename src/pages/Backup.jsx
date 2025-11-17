import { useEffect, useMemo, useState } from 'react'
import { Tabs, Table, Space, Button, Modal, Form, Input, Typography, message } from 'antd'
import dayjs from 'dayjs'
import {
  fetchBackups, requestBackup, deleteBackup, downloadBackup, restoreBackup
} from '../api/client'

export default function Backup() {
  const [backups, setBackups] = useState([])
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm] = Form.useForm()

  const me = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
  }, [])

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchBackups()
        setBackups(data || [])
      } catch (err) {
        message.error('Không thể tải dữ liệu: ' + (err?.response?.data?.message || err.message))
      }
    }
    load()
  }, [])

  const onCreateBackup = async () => {
    try {
      const values = await createForm.validateFields()
      const created = await requestBackup({ name: values.name })
      setBackups(prev => [created, ...prev])
      setCreateOpen(false)
      createForm.resetFields()
      message.success('Đã tạo bản sao lưu')
    } catch (e) {
      if (e?.errorFields) return
      message.error('Không thể tạo bản sao lưu')
    }
  }

  const onDownloadBackup = async (record) => {
    try {
      const blob = await downloadBackup(record.id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = record.path?.split('/').pop() || `backup-${record.id}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
      message.success('Đã tải file backup')
    } catch (err) {
      message.error('Không thể tải file: ' + (err?.response?.data?.message || err.message))
    }
  }

  const onRestoreBackup = (record) => {
    Modal.confirm({
      title: 'Phục hồi dữ liệu từ backup?',
      content: 'Hệ thống sẽ chèn/ghi đè các bản ghi theo ID. Hãy đảm bảo bạn hiểu rủi ro trước khi thực hiện.',
      okText: 'Phục hồi',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          const res = await restoreBackup(record.id)
          message.success('Phục hồi thành công')
        } catch (err) {
          message.error('Không thể phục hồi: ' + (err?.response?.data?.message || err.message))
        }
      }
    })
  }

  const onDeleteBackup = (record) => {
    Modal.confirm({
      title: 'Xóa bản sao lưu?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okButtonProps: { danger: true },
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await deleteBackup(record.id)
          setBackups(prev => prev.filter(b => b.id !== record.id))
          message.success('Đã xóa backup')
        } catch (err) {
          message.error('Không thể xóa backup: ' + (err?.response?.data?.message || err.message))
        }
      }
    })
  }

  const backupColumns = [
    { title: 'Tên', dataIndex: 'name', key: 'name' },
    { title: 'Kích thước', dataIndex: 'file_size', key: 'file_size' },
    { title: 'Tạo lúc', dataIndex: 'created_at', key: 'created_at', render: (v) => dayjs(v).format('YYYY-MM-DD HH:mm') },
    { title: 'Thao tác', key: 'actions', render: (_, record) => (
      <Space>
        <Button size="small" onClick={() => onDownloadBackup(record)}>Tải về</Button>
        <Button
          size="small"
          type="primary"
          disabled={!String(record.path || '').toLowerCase().endsWith('.json')}
          onClick={() => onRestoreBackup(record)}
        >Phục hồi</Button>
        {me?.role === 'admin' && (
          <Button danger size="small" onClick={() => onDeleteBackup(record)}>Xóa</Button>
        )}
      </Space>
    )}
  ]

  // Đã lược bỏ tính năng Lịch sao lưu và Nhật ký tải về

  return (
    <div>
      <Typography.Title level={3}>Sao lưu & Phục hồi dữ liệu</Typography.Title>
      <div>
        <Space style={{ marginBottom: 16 }}>
          <Button type="primary" onClick={() => setCreateOpen(true)}>Tạo bản sao lưu</Button>
        </Space>
        <Table rowKey="id" dataSource={backups} columns={backupColumns} pagination={{ pageSize: 8 }} />
        <Modal title="Tạo bản sao lưu" open={createOpen} onOk={onCreateBackup} onCancel={() => setCreateOpen(false)} okText="Tạo" cancelText="Hủy">
          <Form form={createForm} layout="vertical">
            <Form.Item label="Tên" name="name" rules={[{ required: true, message: 'Nhập tên bản sao lưu' }]}>
              <Input placeholder="Ví dụ: Toàn bộ dữ liệu tháng 11" />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </div>
  )
}
