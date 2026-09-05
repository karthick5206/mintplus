package com.mintplus.data.viewmodel;

import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.mintplus.data.network.request.OrderRequest;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.OrderDetailsResponse;
import com.mintplus.data.preference.IPreferenceManager;
import com.mintplus.data.repository.CheckoutRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

@HiltViewModel
public class CheckoutViewModel extends ViewModel {


    private final CheckoutRepository mCheckoutRepository;

    public MutableLiveData<LoginResponse> OrderrespLiveData = new MutableLiveData<>();
    public MutableLiveData<OrderDetailsResponse> OrderDtlsRespLiveData = new MutableLiveData<>();

    @Inject
    public CheckoutViewModel(CheckoutRepository aCheckoutRepository) {
        this.mCheckoutRepository = aCheckoutRepository;
    }

    public void PostOrderDetails(OrderRequest aRequest) {
        mCheckoutRepository.PstOrderRecords(aRequest).subscribe(resLoginReturn -> OrderrespLiveData.postValue(resLoginReturn));
    }

    public void GetOrderDetails(OrderRequest aRequest) {
        mCheckoutRepository.GetOrderRecords(aRequest).subscribe(resLoginReturn -> OrderDtlsRespLiveData.postValue(resLoginReturn));
    }
}
