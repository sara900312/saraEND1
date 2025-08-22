// محيلية قوية لحفظ بيانات المصادقة
export class AuthStorage {
  // حفظ بيانات تسجيل دخول المدير
  static setAdminAuth(value: boolean): boolean {
    try {
      localStorage.setItem('adminAuth', value ? 'true' : 'false');
      
      // التحقق من أن البيانات حُفظت فعلاً
      const saved = localStorage.getItem('adminAuth');
      const success = saved === (value ? 'true' : 'false');
      
      console.log('🔐 Admin Auth Save:', { 
        intended: value, 
        saved: saved, 
        success: success 
      });
      
      return success;
    } catch (error) {
      console.error('❌ Error saving admin auth:', error);
      return false;
    }
  }

  // جلب بيانات تسجيل دخول المدير
  static getAdminAuth(): boolean {
    try {
      const value = localStorage.getItem('adminAuth');
      const isValid = value === 'true';
      
      console.log('🔐 Admin Auth Get:', { 
        rawValue: value, 
        isValid: isValid 
      });
      
      return isValid;
    } catch (error) {
      console.error('❌ Error getting admin auth:', error);
      return false;
    }
  }

  // حفظ بيانات تسجيل دخول المتجر
  static setStoreAuth(storeData: { id: string; name: string }): boolean {
    try {
      if (!storeData.id || !storeData.name) {
        console.error('❌ Invalid store data provided');
        return false;
      }

      const dataString = JSON.stringify(storeData);
      localStorage.setItem('storeAuth', dataString);
      
      // التحقق من أن البيانات حُفظت فعلاً
      const saved = localStorage.getItem('storeAuth');
      let success = false;
      
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          success = parsed.id === storeData.id && parsed.name === storeData.name;
        } catch (e) {
          success = false;
        }
      }
      
      console.log('🏪 Store Auth Save:', { 
        intended: storeData, 
        saved: saved, 
        success: success 
      });
      
      return success;
    } catch (error) {
      console.error('❌ Error saving store auth:', error);
      return false;
    }
  }

  // جلب بيانات تسجيل دخول المتجر
  static getStoreAuth(): { id: string; name: string } | null {
    try {
      const value = localStorage.getItem('storeAuth');
      
      if (!value) {
        console.log('🏪 Store Auth Get: No data found');
        return null;
      }

      const parsed = JSON.parse(value);
      
      if (!parsed.id || !parsed.name) {
        console.error('❌ Invalid store auth data:', parsed);
        this.clearStoreAuth(); // تنظيف البيانات المعطوبة
        return null;
      }

      console.log('🏪 Store Auth Get: Valid data found', { 
        id: parsed.id, 
        name: parsed.name 
      });
      
      return parsed;
    } catch (error) {
      console.error('❌ Error getting store auth:', error);
      this.clearStoreAuth(); // تنظيف البيانات المعطوبة
      return null;
    }
  }

  // مسح بيانات تسجيل دخول المدير
  static clearAdminAuth(): void {
    try {
      localStorage.removeItem('adminAuth');
      console.log('🧹 Admin auth cleared');
    } catch (error) {
      console.error('❌ Error clearing admin auth:', error);
    }
  }

  // مسح بيانات تسجيل دخول المتجر
  static clearStoreAuth(): void {
    try {
      localStorage.removeItem('storeAuth');
      console.log('🧹 Store auth cleared');
    } catch (error) {
      console.error('❌ Error clearing store auth:', error);
    }
  }

  // فحص إذا كان localStorage متاح
  static isLocalStorageAvailable(): boolean {
    try {
      const test = '__test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (error) {
      console.error('❌ localStorage not available:', error);
      return false;
    }
  }
}
