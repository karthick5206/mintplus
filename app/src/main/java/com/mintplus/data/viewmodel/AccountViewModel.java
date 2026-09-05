package com.mintplus.data.viewmodel;

import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.mintplus.data.network.request.AddressRequest;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.request.OrderRequest;
import com.mintplus.data.network.response.AccountMenuResponse;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.data.network.response.AddressResponse;
import com.mintplus.data.network.response.AllProductsResponse;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.OrdersResponse;
import com.mintplus.data.preference.IPreferenceManager;
import com.mintplus.data.repository.AccountRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

@HiltViewModel
public class AccountViewModel extends ViewModel {

    private final AccountRepository mAccountRepository;

    public MutableLiveData<AccountMenuResponse> AccountmenuLiveData = new MutableLiveData<>();
    public MutableLiveData<AddressResponse> AddAddressLiveData = new MutableLiveData<>();
    public MutableLiveData<AddressResponse> DeleteAddressLiveData = new MutableLiveData<>();
    public MutableLiveData<AddressResponse> AllAddressLiveData = new MutableLiveData<>();
    public MutableLiveData<OrdersResponse> AllOrderdsLiveData = new MutableLiveData<>();
    public MutableLiveData<LoginResponse> InviteReferralsLiveData = new MutableLiveData<>();
    public MutableLiveData<LoginResponse> OrderStatusLiveData = new MutableLiveData<>();

    @Inject
    public AccountViewModel(AccountRepository aAccountRepository) {
        this.mAccountRepository = aAccountRepository;
    }

    public void getAccountMenus() {
        mAccountRepository.getAccountmenus().subscribe(resLoginReturn -> AccountmenuLiveData.postValue(resLoginReturn));
    }

    public void AddShippingAddress(AddressRequest aAddressRequest) {
        mAccountRepository.PostManageAddress(aAddressRequest).subscribe(resLoginReturn -> AddAddressLiveData.postValue(resLoginReturn));
    }

    public void DeleteShippingAddress(AddressRequest aAddressRequest) {
        mAccountRepository.PostDeleteAddress(aAddressRequest).subscribe(resLoginReturn -> DeleteAddressLiveData.postValue(resLoginReturn));
    }

    public void GetShippingAddress(AddressRequest aAddressRequest) {
        mAccountRepository.PostGetAllAddress(aAddressRequest).subscribe(resLoginReturn -> AllAddressLiveData.postValue(resLoginReturn));
    }

    public void GetAllOrders(AddressRequest aOrderRequest) {
        mAccountRepository.PostGetAllOrders(aOrderRequest).subscribe(resLoginReturn -> AllOrderdsLiveData.postValue(resLoginReturn));
    }

    public void ChangeOrderStatus(OrderRequest aOrderRequest) {
        mAccountRepository.PostOrderStatus(aOrderRequest).subscribe(resLoginReturn -> OrderStatusLiveData.postValue(resLoginReturn));
    }

    public void InviteReferrals(CommonRequest aCommonRequest) {
        mAccountRepository.PostInviteReferrals(aCommonRequest).subscribe(resLoginReturn -> InviteReferralsLiveData.postValue(resLoginReturn));
    }
}
