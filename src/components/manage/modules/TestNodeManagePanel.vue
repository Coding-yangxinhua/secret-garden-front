<template>
  <section class="manage-module">
    <ManageModuleHeader title="测试分流" description="将指定游戏账号固定运行在测试节点，便于实际使用验证。" />
    <div class="manage-panel">
      <TestNodeConfig />
    </div>
  </section>
</template>

<script setup>
import TestNodeConfig from '@/components/TestNodeConfig.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'
</script>
