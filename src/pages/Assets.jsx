import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { Tabs, Table, Space, Button, Modal, Form, Input, Select, DatePicker, InputNumber, Tag, Typography, message } from 'antd'
import { 
  fetchAssets, createAsset, updateAsset, deleteAsset,
  fetchAllocations, createAllocation, deleteAllocation, updateAllocation,
  fetchMaintenance, createMaintenance, deleteMaintenance, updateMaintenance,
  fetchClassrooms, fetchAssetCategories
} from '../api/client'

// Category options from DB
const initialCategoryOptions = [{ label: 'Tất cả', value: '' }]

export default function Assets() {
  const [tabKey, setTabKey] = useState('catalog')

  // Catalog state
  const [assets, setAssets] = useState([])
  const [categoryFilter, setCategoryFilter] = useState('')
  const [categoryOptions, setCategoryOptions] = useState(initialCategoryOptions)
  const [createAssetOpen, setCreateAssetOpen] = useState(false)
  const [editAssetOpen, setEditAssetOpen] = useState(false)
  const [assetForm] = Form.useForm()
  const [editAssetForm] = Form.useForm()
  const [editingAsset, setEditingAsset] = useState(null)

  // Allocation state
  const [allocations, setAllocations] = useState([])
  const [allocateOpen, setAllocateOpen] = useState(false)
  const [allocateForm] = Form.useForm()
  const [classrooms, setClassrooms] = useState([])
  const [editAllocationOpen, setEditAllocationOpen] = useState(false)
  const [editAllocationForm] = Form.useForm()
  const [editingAllocation, setEditingAllocation] = useState(null)

  // Maintenance state
  const [maintenances, setMaintenances] = useState([])
  const [maintenanceOpen, setMaintenanceOpen] = useState(false)
  const [maintenanceForm] = Form.useForm()
  const [editMaintenanceOpen, setEditMaintenanceOpen] = useState(false)
  const [editMaintenanceForm] = Form.useForm()
  const [editingMaintenance, setEditingMaintenance] = useState(null)

  // Inventory state
  const [inventories, setInventories] = useState(() => [
    { id: 1, name: 'Kiểm kê Q4/2024', startDate: '2024-10-15', location: 'Toàn trường', total: 120, missing: 3, newFound: 1, status: 'completed' },
  ])
  const [inventoryOpen, setInventoryOpen] = useState(false)
  const [inventoryForm] = Form.useForm()

  useEffect(() => {
    const load = async () => {
      try {
        if (tabKey === 'catalog') {
          // Load categories from DB
          try {
            const cats = await fetchAssetCategories()
            const opts = [
              { label: 'Tất cả', value: '' },
              ...cats.map(c => ({ label: c, value: c }))
            ]
            setCategoryOptions(opts)
          } catch (e) {
            // silently ignore, keep existing options
          }
          const res = await fetchAssets({ page: 1, limit: 100, category: categoryFilter || undefined })
          setAssets(res.data || [])
        } else if (tabKey === 'allocation') {
          const cls = await fetchClassrooms({})
          setClassrooms(cls || [])
          const res = await fetchAllocations()
          setAllocations(res || [])
        } else if (tabKey === 'maintenance') {
          const res = await fetchMaintenance()
          setMaintenances(res || [])
        }
      } catch (err) {
        message.error('Không thể tải dữ liệu: ' + (err?.response?.data?.message || err.message))
      }
    }
    load()
  }, [tabKey, categoryFilter])

  const filteredAssets = useMemo(() => {
    if (!categoryFilter) return assets
    return assets.filter(a => a.category === categoryFilter)
  }, [assets, categoryFilter])

  const assetColumns = useMemo(() => [
    { title: 'Mã tài sản', dataIndex: 'code', key: 'code' },
    { title: 'Tên', dataIndex: 'name', key: 'name' },
    { title: 'Danh mục', dataIndex: 'category', key: 'category', render: (c) => {
      const map = { furniture: { color: 'geekblue', text: 'Bàn ghế' }, electrical: { color: 'volcano', text: 'Thiết bị điện' }, toy: { color: 'green', text: 'Đồ chơi' }, other: { color: 'default', text: 'Khác' } }
      const m = map[c] || { color: 'default', text: c }
      return <Tag color={m.color}>{m.text}</Tag>
    } },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (s) => {
      const m = s === 1 ? { color: 'blue', text: 'Sử dụng' } : { color: 'default', text: 'Ngừng dùng' }
      return <Tag color={m.color}>{m.text}</Tag>
    } },
    { title: 'Ngày mua', dataIndex: 'purchase_date', key: 'purchase_date' },
    { title: 'Giá trị (₫)', dataIndex: 'unit_cost', key: 'unit_cost', render: (v) => v?.toLocaleString('vi-VN') },
    { title: 'Thao tác', key: 'actions', render: (_, record) => (
      <Space>
        <Button size="small" onClick={() => {
          setEditingAsset(record)
          setEditAssetOpen(true)
          editAssetForm.setFieldsValue({
            code: record.code,
            name: record.name,
            category: record.category,
            status: record.status,
            purchase_date: record.purchase_date ? dayjs(record.purchase_date) : null,
            unit_cost: record.unit_cost,
          })
        }}>Sửa</Button>
        <Button danger size="small" onClick={() => onDeleteAsset(record.id)}>Xóa</Button>
      </Space>
    )},
  ], [editAssetForm])

  const onCreateAsset = async () => {
    try {
      const values = await assetForm.validateFields()
      const payload = {
        code: values.code,
        name: values.name,
        category: values.category,
        status: values.status,
        purchase_date: values.purchase_date?.format('YYYY-MM-DD') || null,
        unit_cost: values.unit_cost,
      }
      const created = await createAsset(payload)
      setAssets(prev => [created, ...prev])
      setCreateAssetOpen(false)
      assetForm.resetFields()
      message.success('Đã tạo tài sản')
    } catch (e) {
      if (e?.errorFields) return
      const msg = e?.response?.data?.message || e.message || 'Không thể tạo tài sản'
      message.error(msg)
    }
  }

  const onUpdateAsset = async () => {
    try {
      const values = await editAssetForm.validateFields()
      const payload = {
        code: values.code,
        name: values.name,
        category: values.category,
        status: values.status,
        purchase_date: values.purchase_date?.format('YYYY-MM-DD') || null,
        unit_cost: values.unit_cost,
      }
      const updated = await updateAsset(editingAsset.id, payload)
      setAssets(prev => prev.map(a => a.id === editingAsset.id ? updated : a))
      setEditAssetOpen(false)
      setEditingAsset(null)
      editAssetForm.resetFields()
      message.success('Đã cập nhật tài sản')
    } catch (e) {
      if (e?.errorFields) return
      const msg = e?.response?.data?.message || e.message || 'Không thể cập nhật tài sản'
      message.error(msg)
    }
  }

  const onDeleteAsset = (id) => {
    Modal.confirm({
      title: 'Xóa tài sản?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okButtonProps: { danger: true },
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await deleteAsset(id)
          // Cập nhật danh sách tại chỗ
          setAssets(prev => prev.filter(a => a.id !== id))
          // Refetch để đồng bộ với DB (tránh trường hợp UI không phản ánh đúng)
          try {
            const res = await fetchAssets({ page: 1, limit: 100, category: categoryFilter || undefined })
            setAssets(res.data || [])
          } catch (e) {
            // Nếu refetch lỗi, vẫn giữ cập nhật cục bộ
          }
          message.success('Đã xóa tài sản')
        } catch (err) {
          const msg = err?.response?.data?.message || err.message || 'Không thể xóa tài sản'
          message.error('Không thể xóa tài sản: ' + msg)
        }
      }
    })
  }

  const allocationColumns = useMemo(() => [
    { title: 'Mã TS', dataIndex: 'asset_code', key: 'asset_code' },
    { title: 'Tên TS', dataIndex: 'asset_name', key: 'asset_name' },
    { title: 'Cấp cho lớp', dataIndex: 'classroom_name', key: 'classroom_name' },
    { title: 'Ngày cấp', dataIndex: 'assigned_at', key: 'assigned_at' },
    { title: 'Ghi chú', dataIndex: 'note', key: 'note' },
    { title: 'Thao tác', key: 'actions', render: (_, record) => (
      <Space>
        <Button size="small" onClick={() => {
          setEditingAllocation(record)
          setEditAllocationOpen(true)
          editAllocationForm.setFieldsValue({
            classroomId: classrooms.find(c => c.name === record.classroom_name)?.id,
            allocatedDate: record.assigned_at ? dayjs(record.assigned_at) : null,
            note: record.note || ''
          })
        }}>Sửa</Button>
        <Button danger size="small" onClick={() => onDeleteAllocation(record.id)}>Xóa</Button>
      </Space>
    )},
  ], [classrooms, editAllocationForm])

  const onCreateAllocation = async () => {
    try {
      const values = await allocateForm.validateFields()
      const payload = {
        asset_id: values.assetId,
        classroom_id: values.classroomId,
        note: values.note || null,
        assigned_at: values.allocatedDate?.format('YYYY-MM-DD') || null,
      }
      const created = await createAllocation(payload)
      // Enrich created with asset code/name for display, if available
      const asset = assets.find(a => a.id === created.asset_id)
      const row = {
        ...created,
        asset_code: asset?.code,
        asset_name: asset?.name,
        classroom_name: classrooms.find(c => c.id === created.classroom_id)?.name,
      }
      setAllocations(prev => [row, ...prev])
      setAllocateOpen(false)
      allocateForm.resetFields()
      message.success('Đã cấp phát tài sản')
    } catch (e) {
      if (e?.errorFields) return
      message.error('Không thể cấp phát tài sản')
    }
  }

  const onDeleteAllocation = async (id) => {
    try {
      await deleteAllocation(id)
      setAllocations(prev => prev.filter(x => x.id !== id))
      message.success('Đã xóa bản ghi cấp phát')
    } catch (err) {
      message.error('Không thể xóa cấp phát: ' + (err?.response?.data?.message || err.message))
    }
  }

  const onUpdateAllocation = async () => {
    try {
      const values = await editAllocationForm.validateFields()
      const payload = {
        classroom_id: values.classroomId,
        assigned_at: values.allocatedDate?.format('YYYY-MM-DD') || null,
        note: values.note || null,
      }
      const updated = await updateAllocation(editingAllocation.id, payload)
      const classroomName = classrooms.find(c => c.id === updated.classroom_id)?.name
      setAllocations(prev => prev.map(a => a.id === editingAllocation.id ? { ...a, ...updated, classroom_name: classroomName } : a))
      setEditAllocationOpen(false)
      setEditingAllocation(null)
      editAllocationForm.resetFields()
      message.success('Đã cập nhật cấp phát')
    } catch (e) {
      if (e?.errorFields) return
      message.error('Không thể cập nhật cấp phát')
    }
  }

  const maintenanceColumns = useMemo(() => [
    { title: 'Mã TS', dataIndex: 'asset_code', key: 'asset_code' },
    { title: 'Tên TS', dataIndex: 'asset_name', key: 'asset_name' },
    { title: 'Mô tả', dataIndex: 'description', key: 'description' },
    { title: 'Ngày bảo trì', dataIndex: 'maintained_at', key: 'maintained_at' },
    { title: 'Chi phí (₫)', dataIndex: 'cost', key: 'cost', render: (v) => v?.toLocaleString('vi-VN') },
    { title: 'Thao tác', key: 'actions', render: (_, record) => (
      <Space>
        <Button size="small" onClick={() => {
          setEditingMaintenance(record)
          setEditMaintenanceOpen(true)
          editMaintenanceForm.setFieldsValue({
            description: record.description || '',
            maintenanceDate: record.maintained_at ? dayjs(record.maintained_at) : null,
            cost: record.cost || 0,
          })
        }}>Sửa</Button>
        <Button danger size="small" onClick={() => onDeleteMaintenance(record.id)}>Xóa</Button>
      </Space>
    )},
  ], [editMaintenanceForm])

  const onCreateMaintenance = async () => {
    try {
      const values = await maintenanceForm.validateFields()
      const payload = {
        asset_id: values.assetId,
        description: values.description,
        maintained_at: values.maintenanceDate?.format('YYYY-MM-DD') || null,
        cost: values.cost,
      }
      const created = await createMaintenance(payload)
      const asset = assets.find(a => a.id === created.asset_id)
      const row = {
        ...created,
        asset_code: asset?.code,
        asset_name: asset?.name,
      }
      setMaintenances(prev => [row, ...prev])
      setMaintenanceOpen(false)
      maintenanceForm.resetFields()
      message.success('Đã thêm bảo trì')
    } catch (e) {
      if (e?.errorFields) return
      message.error('Không thể thêm bảo trì')
    }
  }

  // trạng thái quy trình bảo trì không có trong DB, bỏ qua

  const onDeleteMaintenance = async (id) => {
    try {
      await deleteMaintenance(id)
      setMaintenances(prev => prev.filter(x => x.id !== id))
      message.success('Đã xóa bản ghi bảo trì')
    } catch (err) {
      message.error('Không thể xóa bảo trì: ' + (err?.response?.data?.message || err.message))
    }
  }

  const onUpdateMaintenance = async () => {
    try {
      const values = await editMaintenanceForm.validateFields()
      const payload = {
        description: values.description,
        maintained_at: values.maintenanceDate?.format('YYYY-MM-DD') || null,
        cost: values.cost,
      }
      const updated = await updateMaintenance(editingMaintenance.id, payload)
      setMaintenances(prev => prev.map(m => m.id === editingMaintenance.id ? { ...m, ...updated } : m))
      setEditMaintenanceOpen(false)
      setEditingMaintenance(null)
      editMaintenanceForm.resetFields()
      message.success('Đã cập nhật bảo trì')
    } catch (e) {
      if (e?.errorFields) return
      message.error('Không thể cập nhật bảo trì')
    }
  }

  const inventoryColumns = useMemo(() => [
    { title: 'Phiên', dataIndex: 'name', key: 'name' },
    { title: 'Ngày bắt đầu', dataIndex: 'startDate', key: 'startDate' },
    { title: 'Khu vực', dataIndex: 'location', key: 'location' },
    { title: 'Tổng', dataIndex: 'total', key: 'total' },
    { title: 'Thiếu', dataIndex: 'missing', key: 'missing' },
    { title: 'Phát hiện mới', dataIndex: 'newFound', key: 'newFound' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (s) => <Tag color={s==='completed'?'green':'blue'}>{s==='completed'?'Hoàn tất':'Đang chạy'}</Tag> },
    { title: 'Thao tác', key: 'actions', render: (_, record) => (
      <Space>
        {record.status !== 'completed' && (
          <Button size="small" type="primary" onClick={() => onCompleteInventory(record.id)}>Hoàn tất</Button>
        )}
        <Button danger size="small" onClick={() => onDeleteInventory(record.id)}>Xóa</Button>
      </Space>
    )},
  ], [])

  const onCreateInventory = async () => {
    try {
      const values = await inventoryForm.validateFields()
      const newInv = {
        id: inventories.length ? Math.max(...inventories.map(x => x.id)) + 1 : 1,
        name: values.name,
        startDate: values.startDate?.format('YYYY-MM-DD') || '',
        location: values.location,
        total: 0,
        missing: 0,
        newFound: 0,
        status: 'running',
      }
      setInventories(prev => [newInv, ...prev])
      setInventoryOpen(false)
      inventoryForm.resetFields()
      message.success('Đã tạo phiên kiểm kê')
    } catch (e) {
      if (e?.errorFields) return
      message.error('Không thể tạo phiên kiểm kê')
    }
  }

  const onCompleteInventory = (id) => {
    setInventories(prev => prev.map(x => x.id === id ? { ...x, status: 'completed', total: x.total || 100, missing: x.missing || 2, newFound: x.newFound || 1 } : x))
    message.success('Đã hoàn tất kiểm kê')
  }

  const onDeleteInventory = (id) => {
    setInventories(prev => prev.filter(x => x.id !== id))
    message.success('Đã xóa phiên kiểm kê')
  }

  return (
    <div>
      <Typography.Title level={3}>Tài sản và Cơ sở vật chất</Typography.Title>
      <Tabs activeKey={tabKey} onChange={setTabKey} items={[
        {
          key: 'catalog',
          label: 'Danh mục tài sản',
          children: (
            <div>
              <Space style={{ marginBottom: 16 }} wrap>
                <Select style={{ width: 220 }} value={categoryFilter} options={categoryOptions} onChange={setCategoryFilter} placeholder="Lọc theo danh mục" />
                <Button type="primary" onClick={() => setCreateAssetOpen(true)}>Tạo tài sản</Button>
              </Space>
              <Table rowKey="id" dataSource={filteredAssets} columns={assetColumns} pagination={{ pageSize: 10 }} />

              <Modal title="Tạo tài sản" open={createAssetOpen} onOk={onCreateAsset} onCancel={() => setCreateAssetOpen(false)} okText="Tạo" cancelText="Hủy">
                <Form form={assetForm} layout="vertical">
                  <Form.Item label="Mã tài sản" name="code" rules={[{ required: true }]}> 
                    <Input placeholder="TS-XXXX" />
                  </Form.Item>
                  <Form.Item label="Tên tài sản" name="name" rules={[{ required: true }]}> 
                    <Input />
                  </Form.Item>
                  <Form.Item label="Danh mục" name="category" rules={[{ required: true }]}> 
                    <Select options={categoryOptions.filter(x => x.value)} />
                  </Form.Item>
                  <Form.Item label="Trạng thái" name="status" rules={[{ required: true }]}> 
                    <Select options={[{label:'Sử dụng', value:1}, {label:'Ngừng dùng', value:0}]} />
                  </Form.Item>
                  <Form.Item label="Ngày mua" name="purchase_date"> 
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Giá trị" name="unit_cost" rules={[{ required: true }]}> 
                    <InputNumber style={{ width: '100%' }} min={0} step={10000} formatter={(v)=>`${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
                  </Form.Item>
                </Form>
              </Modal>

              <Modal title={editingAsset ? `Sửa tài sản: ${editingAsset.name}` : 'Sửa tài sản'} open={editAssetOpen} onOk={onUpdateAsset} onCancel={() => { setEditAssetOpen(false); setEditingAsset(null) }} okText="Lưu" cancelText="Hủy">
                <Form form={editAssetForm} layout="vertical">
                  <Form.Item label="Mã tài sản" name="code" rules={[{ required: true }]}> 
                    <Input />
                  </Form.Item>
                  <Form.Item label="Tên tài sản" name="name" rules={[{ required: true }]}> 
                    <Input />
                  </Form.Item>
                  <Form.Item label="Danh mục" name="category" rules={[{ required: true }]}> 
                    <Select options={categoryOptions.filter(x => x.value)} />
                  </Form.Item>
                  <Form.Item label="Trạng thái" name="status" rules={[{ required: true }]}> 
                    <Select options={[{label:'Sử dụng', value:1}, {label:'Ngừng dùng', value:0}]} />
                  </Form.Item>
                  <Form.Item label="Ngày mua" name="purchase_date"> 
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Giá trị" name="unit_cost" rules={[{ required: true }]}> 
                    <InputNumber style={{ width: '100%' }} min={0} step={10000} formatter={(v)=>`${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
                  </Form.Item>
                </Form>
              </Modal>
            </div>
          )
        },
        {
          key: 'allocation',
          label: 'Cấp phát',
          children: (
            <div>
              <Space style={{ marginBottom: 16 }} wrap>
                <Button type="primary" onClick={() => setAllocateOpen(true)}>Cấp phát tài sản</Button>
              </Space>
              <Table rowKey="id" dataSource={allocations} columns={allocationColumns} pagination={{ pageSize: 10 }} />

              <Modal title="Cấp phát tài sản" open={allocateOpen} onOk={onCreateAllocation} onCancel={() => setAllocateOpen(false)} okText="Cấp phát" cancelText="Hủy">
                <Form form={allocateForm} layout="vertical">
                  <Form.Item label="Tài sản" name="assetId" rules={[{ required: true }]}> 
                    <Select options={assets.map(a => ({ label: `${a.code} - ${a.name}`, value: a.id }))} placeholder="Chọn tài sản" />
                  </Form.Item>
                  <Form.Item label="Lớp học" name="classroomId" rules={[{ required: true }]}> 
                    <Select options={classrooms.map(c => ({ label: `${c.name} (${c.school_year})`, value: c.id }))} placeholder="Chọn lớp" />
                  </Form.Item>
                  <Form.Item label="Ngày cấp" name="allocatedDate"> 
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Ghi chú/Cấp cho" name="note"> 
                    <Input placeholder="Ví dụ: Lớp Mầm 1 / Phòng thể chất" />
                  </Form.Item>
                </Form>
              </Modal>

              <Modal title={editingAllocation ? `Sửa cấp phát: ${editingAllocation.asset_code}` : 'Sửa cấp phát'} open={editAllocationOpen} onOk={onUpdateAllocation} onCancel={() => { setEditAllocationOpen(false); setEditingAllocation(null) }} okText="Lưu" cancelText="Hủy">
                <Form form={editAllocationForm} layout="vertical">
                  <Form.Item label="Lớp học" name="classroomId" rules={[{ required: true }]}> 
                    <Select options={classrooms.map(c => ({ label: `${c.name} (${c.school_year})`, value: c.id }))} placeholder="Chọn lớp" />
                  </Form.Item>
                  <Form.Item label="Ngày cấp" name="allocatedDate"> 
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Ghi chú/Cấp cho" name="note"> 
                    <Input placeholder="Ví dụ: Lớp Mầm 1 / Phòng thể chất" />
                  </Form.Item>
                </Form>
              </Modal>
            </div>
          )
        },
        {
          key: 'maintenance',
          label: 'Bảo trì',
          children: (
            <div>
              <Space style={{ marginBottom: 16 }} wrap>
                <Button type="primary" onClick={() => setMaintenanceOpen(true)}>Thêm bảo trì</Button>
              </Space>
              <Table rowKey="id" dataSource={maintenances} columns={maintenanceColumns} pagination={{ pageSize: 10 }} />

              <Modal title="Thêm bảo trì" open={maintenanceOpen} onOk={onCreateMaintenance} onCancel={() => setMaintenanceOpen(false)} okText="Thêm" cancelText="Hủy">
                <Form form={maintenanceForm} layout="vertical">
                  <Form.Item label="Tài sản" name="assetId" rules={[{ required: true }]}> 
                    <Select options={assets.map(a => ({ label: `${a.code} - ${a.name}`, value: a.id }))} />
                  </Form.Item>
                  <Form.Item label="Mô tả" name="description" rules={[{ required: true }]}> 
                    <Input />
                  </Form.Item>
                  <Form.Item label="Ngày bảo trì" name="maintenanceDate"> 
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Chi phí" name="cost" rules={[{ required: true }]}> 
                    <InputNumber style={{ width: '100%' }} min={0} step={50000} formatter={(v)=>`${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
                  </Form.Item>
                </Form>
              </Modal>

              <Modal title={editingMaintenance ? `Sửa bảo trì: ${editingMaintenance.asset_code}` : 'Sửa bảo trì'} open={editMaintenanceOpen} onOk={onUpdateMaintenance} onCancel={() => { setEditMaintenanceOpen(false); setEditingMaintenance(null) }} okText="Lưu" cancelText="Hủy">
                <Form form={editMaintenanceForm} layout="vertical">
                  <Form.Item label="Mô tả" name="description" rules={[{ required: true }]}> 
                    <Input />
                  </Form.Item>
                  <Form.Item label="Ngày bảo trì" name="maintenanceDate"> 
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Chi phí" name="cost" rules={[{ required: true }]}> 
                    <InputNumber style={{ width: '100%' }} min={0} step={50000} formatter={(v)=>`${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
                  </Form.Item>
                </Form>
              </Modal>
            </div>
          )
        },
        {
          key: 'inventory',
          label: 'Kiểm kê',
          children: (
            <div>
              <Space style={{ marginBottom: 16 }} wrap>
                <Button type="primary" onClick={() => setInventoryOpen(true)}>Tạo phiên kiểm kê</Button>
              </Space>
              <Table rowKey="id" dataSource={inventories} columns={inventoryColumns} pagination={{ pageSize: 10 }} />

              <Modal title="Tạo phiên kiểm kê" open={inventoryOpen} onOk={onCreateInventory} onCancel={() => setInventoryOpen(false)} okText="Tạo" cancelText="Hủy">
                <Form form={inventoryForm} layout="vertical">
                  <Form.Item label="Tên phiên" name="name" rules={[{ required: true }]}>
                    <Input placeholder="Ví dụ: Kiểm kê Q4/2024" />
                  </Form.Item>
                  <Form.Item label="Ngày bắt đầu" name="startDate" rules={[{ required: true }]}>
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Khu vực" name="location" rules={[{ required: true }]}>
                    <Input placeholder="Toàn trường / Phòng / Khu vực" />
                  </Form.Item>
                </Form>
              </Modal>
            </div>
          )
        },
      ]} />
    </div>
  )
}
